import { useCallback, useEffect, useRef, useState } from 'react';
import {
  INITIAL_AGENTS,
  INITIAL_CHANGED_RESOURCES,
  INITIAL_DAG_NODES,
  INITIAL_EVENTS,
  INITIAL_FLAGS,
  INITIAL_MEMORIES,
  INITIAL_SUGGESTIONS,
  REPO_META,
  SIMULATED_LOG_POOL,
} from '../data/jarvisData';
import {
  BusEvent,
  ChangedResource,
  ConnectionMode,
  DagNode,
  DesktopAgentInfo,
  EmergencyStopState,
  EventSeverity,
  FeatureFlags,
  GuardAction,
  GuardStatus,
  MemoryRecord,
  ProactiveSuggestion,
} from '../types/jarvis';

function formatTimeNow(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

export function evaluateGuardPolicy(
  probability: number,
  threshold: number,
  flags: FeatureFlags,
  hasDeterministicDiff: boolean
): { status: GuardStatus; action: GuardAction; canProceed: boolean; rationale: string } {
  if (!flags.consistency_guard_enabled) {
    return {
      status: 'CONSISTENT',
      action: 'PROCEED',
      canProceed: true,
      rationale: 'Consistency Guard disabled — pass-through mode active.',
    };
  }

  const triggered = probability >= threshold || hasDeterministicDiff;
  if (!triggered) {
    return {
      status: 'CONSISTENT',
      action: 'PROCEED',
      canProceed: true,
      rationale: `Probability ${probability.toFixed(2)} < τ(${threshold.toFixed(2)}) and no hard diffs.`,
    };
  }

  if (!flags.warning_mode_enabled && !flags.controlled_blocking_enabled) {
    return {
      status: 'CONSISTENT',
      action: 'PROCEED',
      canProceed: true,
      rationale: 'Phase 13 Logging-Only Guard — drift logged without blocking execution.',
    };
  }

  if (flags.controlled_blocking_enabled) {
    if (probability >= 0.85) {
      return {
        status: 'REPLAN_REQUIRED',
        action: 'REPLAN',
        canProceed: false,
        rationale: `Severe mismatch (p=${probability.toFixed(2)} ≥ 0.85) → DecisionAction.FAIL / route to Planner.`,
      };
    }
    return {
      status: 'MISMATCH',
      action: 'RECOVER',
      canProceed: false,
      rationale: `Moderate mismatch (p=${probability.toFixed(2)} or hard diff) → DecisionAction.RETRY / FALLBACK.`,
    };
  }

  return {
    status: 'WARNING',
    action: 'WARN',
    canProceed: true,
    rationale: 'Phase 14 Warning Mode — emits warning telemetry without blocking execution.',
  };
}

export function useJarvisTelemetry() {
  const [connectionMode, setConnectionMode] = useState<ConnectionMode>('SIMULATION');
  const [flags, setFlags] = useState<FeatureFlags>(INITIAL_FLAGS);
  const [dagNodes, setDagNodes] = useState<DagNode[]>(INITIAL_DAG_NODES);
  const [agents, setAgents] = useState<DesktopAgentInfo[]>(INITIAL_AGENTS);
  const [memories, setMemories] = useState<MemoryRecord[]>(INITIAL_MEMORIES);
  const [suggestions, setSuggestions] = useState<ProactiveSuggestion[]>(INITIAL_SUGGESTIONS);
  const [changedResources, setChangedResources] = useState<ChangedResource[]>(INITIAL_CHANGED_RESOURCES);
  const [events, setEvents] = useState<BusEvent[]>(INITIAL_EVENTS);
  const [eventsPaused, setEventsPaused] = useState(false);

  const [cpuSeries, setCpuSeries] = useState<number[]>([22, 26, 24, 31, 29, 25, 28, 34, 30, 27, 25, 29]);
  const [memSeries, setMemSeries] = useState<number[]>([44, 45, 45, 46, 47, 46, 46, 48, 47, 47, 48, 47]);
  const [latencySeries, setLatencySeries] = useState<number[]>([16, 15, 18, 17, 16, 20, 15, 14, 17, 16, 15, 16]);

  const [emergencyStop, setEmergencyStop] = useState<EmergencyStopState>({
    isStopped: false,
    reason: null,
    triggeredAt: null,
    lockFile: '~/.jarvis/emergency_stop.lock',
    hotkey: 'Ctrl+Alt+F12',
  });

  const wsRef = useRef<WebSocket | null>(null);
  const logIndexRef = useRef(0);

  const pushEvent = useCallback(
    (
      severity: EventSeverity,
      source: string,
      topic: string,
      message: string,
      payload?: Record<string, string | number | boolean>
    ) => {
      const ev: BusEvent = {
        id: `ev-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        timestamp: formatTimeNow(),
        severity,
        source,
        topic,
        message,
        payload,
      };
      setEvents((prev) => [ev, ...prev].slice(0, 80));
    },
    []
  );

  // Trigger latched emergency stop (mirrors agent_engine/safety/emergency_stop.py)
  const triggerEmergencyStop = useCallback(
    (reason = 'Manual emergency stop from Command Deck') => {
      setEmergencyStop((prev) => {
        if (prev.isStopped) return prev;
        return {
          ...prev,
          isStopped: true,
          reason,
          triggeredAt: formatTimeNow(),
        };
      });
      setAgents((prev) => prev.map((a) => ({ ...a, status: 'STOPPED' })));
      setDagNodes((prev) =>
        prev.map((n) => (n.status === 'RUNNING' ? { ...n, status: 'RETRYING' } : n))
      );
      pushEvent('CRITICAL', 'EmergencyStop', 'safety.kill_switch', `EMERGENCY STOP LATCHED: ${reason}`, {
        lock_file: '~/.jarvis/emergency_stop.lock',
        cooperative_cancel: true,
      });

      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'EMERGENCY_STOP', reason }));
      }
    },
    [pushEvent]
  );

  const resetEmergencyStop = useCallback(() => {
    setEmergencyStop((prev) => ({
      ...prev,
      isStopped: false,
      reason: null,
      triggeredAt: null,
    }));
    setAgents(INITIAL_AGENTS);
    setDagNodes((prev) =>
      prev.map((n) => (n.id === 'n2_snapshot' ? { ...n, status: 'RUNNING' } : n))
    );
    pushEvent('INFO', 'EmergencyStop', 'safety.reset', 'Emergency stop cleared manually; lock file released.');

    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'EMERGENCY_RESET' }));
    }
  }, [pushEvent]);

  // Global Ctrl+Alt+F12 hotkey listener (mirrors emergency_hotkey.py)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.altKey && e.key === 'F12') {
        e.preventDefault();
        triggerEmergencyStop('Emergency hotkey Ctrl+Alt+F12 activated');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerEmergencyStop]);

  // Toggle individual feature flag
  const toggleFlag = useCallback(
    (key: keyof FeatureFlags) => {
      setFlags((prev) => {
        const nextVal = !prev[key];
        const next = { ...prev, [key]: nextVal };
        pushEvent(
          'GUARD',
          'FeatureFlags',
          'config.flag_updated',
          `${key} → ${nextVal ? 'ENABLED' : 'DISABLED'}`,
          { [key]: nextVal }
        );
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'SET_FLAGS', flags: next }));
        }
        return next;
      });
    },
    [pushEvent]
  );

  const resetFlags = useCallback(() => {
    setFlags(INITIAL_FLAGS);
    pushEvent('INFO', 'FeatureFlags', 'config.reset', 'Feature flags reset to safe simulation profile.');
  }, [pushEvent]);

  // Simulate stepping the DAG execution forward
  const stepDagSimulation = useCallback(() => {
    if (emergencyStop.isStopped) {
      pushEvent('CRITICAL', 'EmergencyStop', 'safety.blocked', 'Action blocked — emergency stop is latched.');
      return;
    }
    setDagNodes((prev) => {
      const runningIdx = prev.findIndex((n) => n.status === 'RUNNING');
      if (runningIdx !== -1) {
        const next = prev.map((n, i) => {
          if (i === runningIdx) {
            return { ...n, status: 'COMPLETED' as const, actualMs: n.estimatedMs - 14, checkpointSaved: true };
          }
          return n;
        });
        const readyIdx = next.findIndex((n) => n.status === 'READY');
        if (readyIdx !== -1) {
          next[readyIdx] = { ...next[readyIdx], status: 'RUNNING' };
        } else {
          const pendingIdx = next.findIndex((n) => n.status === 'PENDING');
          if (pendingIdx !== -1) {
            next[pendingIdx] = { ...next[pendingIdx], status: 'RUNNING' };
          }
        }
        const completedNode = next[runningIdx];
        pushEvent(
          'INFO',
          completedNode.agent,
          'node.completed',
          `Completed ${completedNode.id} (${completedNode.label}) — checkpoint saved.`
        );
        return next;
      }
      const nextPending = prev.findIndex((n) => n.status === 'READY' || n.status === 'PENDING');
      if (nextPending !== -1) {
        const updated = [...prev];
        updated[nextPending] = { ...updated[nextPending], status: 'RUNNING' };
        pushEvent('INFO', updated[nextPending].agent, 'node.started', `Started ${updated[nextPending].id}.`);
        return updated;
      }
      pushEvent('INFO', 'AgentOrchestrator', 'graph.reset', 'All nodes completed — restarting demo execution cycle.');
      return INITIAL_DAG_NODES;
    });
  }, [emergencyStop.isStopped, pushEvent]);

  const resetDagSimulation = useCallback(() => {
    setDagNodes(INITIAL_DAG_NODES);
    pushEvent('INFO', 'AgentOrchestrator', 'graph.reset', 'DAG execution reset to initial checkpoint state.');
  }, [pushEvent]);

  const toggleAgentSafeMode = useCallback(
    (id: string) => {
      setAgents((prev) =>
        prev.map((a) => {
          if (a.id !== id) return a;
          const nextSafe = !a.safeMode;
          pushEvent('INFO', a.name, 'agent.safe_mode', `Dry-run safe mode ${nextSafe ? 'ON' : 'OFF'} for ${a.name}.`);
          return { ...a, safeMode: nextSafe };
        })
      );
    },
    [pushEvent]
  );

  const dismissSuggestion = useCallback((id: string) => {
    setSuggestions((prev) => prev.map((s) => (s.id === id ? { ...s, dismissed: true } : s)));
  }, []);

  const toggleMemoryActive = useCallback(
    (memoryId: string) => {
      setMemories((prev) =>
        prev.map((m) => {
          if (m.memory_id !== memoryId) return m;
          const nextActive = !m.is_active;
          pushEvent(
            'INFO',
            'MemoryRepository',
            'memory.lifecycle',
            `Memory ${memoryId} marked ${nextActive ? 'ACTIVE' : 'ARCHIVED'}.`
          );
          return {
            ...m,
            is_active: nextActive,
            ttl_label: nextActive ? 'Retained' : 'Archived',
          };
        })
      );
    },
    [pushEvent]
  );

  const addMemory = useCallback(
    (summary: string, type: MemoryRecord['memory_type'], tags: string[]) => {
      const record: MemoryRecord = {
        memory_id: `mem-${Math.random().toString(16).slice(2, 8)}`,
        memory_type: type,
        summary,
        content: summary,
        tags: tags.length ? tags : ['manual', 'dashboard'],
        source: 'CommandDeck',
        confidence: 0.95,
        importance: 0.78,
        is_active: true,
        created_at: 'Just now',
        last_accessed_at: 'Just now',
        ttl_label: '30d retention',
      };
      setMemories((prev) => [record, ...prev]);
      pushEvent('INFO', 'MemoryRepository', 'memory.created', `Stored ${type} memory ${record.memory_id}.`);
    },
    [pushEvent]
  );

  const addChangedResource = useCallback(
    (item: ChangedResource) => {
      setChangedResources((prev) => [item, ...prev]);
      pushEvent('GUARD', 'DeterministicChecker', 'diff.injected', `Simulated ${item.change} ${item.type}: ${item.identifier}`);
    },
    [pushEvent]
  );

  const removeChangedResource = useCallback((identifier: string) => {
    setChangedResources((prev) => prev.filter((r) => r.identifier !== identifier));
  }, []);

  // Optional live WebSocket bridge connection to integration/jarvis_bridge_server.py
  const connectLiveBridge = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setConnectionMode('LIVE_CONNECTING');
    pushEvent('INFO', 'BridgeClient', 'ws.connecting', `Attempting WebSocket handshake with ${REPO_META.bridgeWsUrl}...`);

    try {
      const ws = new WebSocket(REPO_META.bridgeWsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnectionMode('LIVE_CONNECTED');
        pushEvent('INFO', 'BridgeClient', 'ws.connected', 'Connected to live JARVIS Python bridge server.');
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.flags) setFlags((prev) => ({ ...prev, ...data.flags }));
          if (data.event) {
            pushEvent(
              data.event.severity || 'INFO',
              data.event.source || 'JARVIS',
              data.event.topic || 'runtime.event',
              data.event.message || 'Telemetry update',
              data.event.payload
            );
          }
          if (typeof data.cpu === 'number') {
            setCpuSeries((prev) => [...prev.slice(1), data.cpu]);
          }
          if (typeof data.memory === 'number') {
            setMemSeries((prev) => [...prev.slice(1), data.memory]);
          }
        } catch {
          // Ignore malformed bridge frames
        }
      };

      ws.onerror = () => {
        setConnectionMode('SIMULATION');
        pushEvent(
          'WARN',
          'BridgeClient',
          'ws.fallback',
          'Live Python bridge not running on :8765 — staying in Simulation Mode.'
        );
      };

      ws.onclose = () => {
        setConnectionMode('SIMULATION');
      };
    } catch {
      setConnectionMode('SIMULATION');
      pushEvent('WARN', 'BridgeClient', 'ws.fallback', 'WebSocket unavailable — staying in Simulation Mode.');
    }
  }, [pushEvent]);

  const disconnectLiveBridge = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setConnectionMode('SIMULATION');
    pushEvent('INFO', 'BridgeClient', 'ws.disconnected', 'Switched back to local Simulation Mode.');
  }, [pushEvent]);

  // Ambient live telemetry loop in simulation mode
  useEffect(() => {
    if (connectionMode !== 'SIMULATION' || emergencyStop.isStopped) return;
    const timer = window.setInterval(() => {
      setCpuSeries((prev) => {
        const last = prev[prev.length - 1] ?? 26;
        const next = Math.max(12, Math.min(68, Math.round(last + (Math.random() - 0.5) * 9)));
        return [...prev.slice(1), next];
      });
      setMemSeries((prev) => {
        const last = prev[prev.length - 1] ?? 46;
        const next = Math.max(38, Math.min(72, Math.round(last + (Math.random() - 0.5) * 3)));
        return [...prev.slice(1), next];
      });
      setLatencySeries((prev) => {
        const next = Math.max(11, Math.min(28, Math.round(16 + (Math.random() - 0.5) * 7)));
        return [...prev.slice(1), next];
      });

      if (!eventsPaused) {
        const template = SIMULATED_LOG_POOL[logIndexRef.current % SIMULATED_LOG_POOL.length];
        logIndexRef.current += 1;
        pushEvent(template.severity, template.source, template.topic, template.message);
      }
    }, 4500);
    return () => window.clearInterval(timer);
  }, [connectionMode, emergencyStop.isStopped, eventsPaused, pushEvent]);

  const isModelAActive =
    flags.model_a_enabled && (flags.model_a_logging_mode || flags.model_a_advisory_mode);
  const isModelBActive = flags.model_b_enabled;
  const isGuardActive = flags.consistency_guard_enabled;

  return {
    connectionMode,
    connectLiveBridge,
    disconnectLiveBridge,
    flags,
    toggleFlag,
    resetFlags,
    isModelAActive,
    isModelBActive,
    isGuardActive,
    dagNodes,
    stepDagSimulation,
    resetDagSimulation,
    agents,
    toggleAgentSafeMode,
    memories,
    toggleMemoryActive,
    addMemory,
    suggestions,
    dismissSuggestion,
    changedResources,
    addChangedResource,
    removeChangedResource,
    events,
    eventsPaused,
    setEventsPaused,
    clearEvents: () => setEvents([]),
    pushEvent,
    cpuSeries,
    memSeries,
    latencySeries,
    emergencyStop,
    triggerEmergencyStop,
    resetEmergencyStop,
  };
}
