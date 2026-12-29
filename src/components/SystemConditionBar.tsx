import React from 'react';
import {
  Activity,
  BatteryCharging,
  Cpu,
  HardDrive,
  MemoryStick,
  Network,
  Thermometer,
  Wifi,
  Zap,
} from 'lucide-react';
import { Sparkline } from './Sparkline';
import { SystemTelemetry } from '../types/cockpit';

interface SystemConditionBarProps {
  telemetry: SystemTelemetry;
}

const RadialGauge: React.FC<{ value: number; color: string; label: string }> = ({
  value,
  color,
  label,
}) => {
  const r = 22;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, value));
  const offset = c - (clamped / 100) * c;

  return (
    <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
      <svg className="h-14 w-14 -rotate-90" viewBox="0 0 56 56">
        <circle cx="28" cy="28" r={r} fill="none" stroke="rgba(51,65,85,0.45)" strokeWidth="4.5" />
        <circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.22,1,0.36,1)' }}
        />
      </svg>
      <div className="absolute flex flex-col items-center leading-none">
        <span className="font-display text-xs font-bold text-white">{clamped}%</span>
        <span className="mt-0.5 font-mono text-[8px] uppercase text-slate-400">{label}</span>
      </div>
    </div>
  );
};

export const SystemConditionBar: React.FC<SystemConditionBarProps> = ({ telemetry }) => {
  const healthColor =
    telemetry.health === 'HALTED'
      ? 'border-rose-500/50 bg-rose-500/10 text-rose-300'
      : telemetry.health === 'ELEVATED'
        ? 'border-amber-500/45 bg-amber-500/10 text-amber-300'
        : 'border-emerald-500/45 bg-emerald-500/10 text-emerald-300';

  return (
    <footer className="hud-panel shrink-0 overflow-hidden px-3 py-2.5 sm:px-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-center">
        {/* SYSTEM CONDITION */}
        <div className="flex items-center gap-3 lg:col-span-2 lg:border-r lg:border-hud-border/70 lg:pr-3">
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${healthColor}`}>
            <Activity className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="hud-label">System Condition</div>
            <div className="mt-0.5 font-display text-sm font-bold text-white">
              {telemetry.health === 'HALTED'
                ? 'HALTED'
                : telemetry.health === 'ELEVATED'
                  ? 'HIGH LOAD'
                  : 'SYSTEM OK'}
            </div>
            <div className="font-mono text-[10px] text-slate-400">
              Up {telemetry.uptime} · {telemetry.processes} proc
            </div>
          </div>
        </div>

        {/* RAM */}
        <div className="flex items-center gap-3 lg:col-span-2 lg:border-r lg:border-hud-border/70 lg:pr-3">
          <RadialGauge value={telemetry.ramPct} color="#818CF8" label="RAM" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-indigo-300">
                <MemoryStick className="h-3 w-3" /> MEMORY
              </span>
            </div>
            <div className="font-mono text-[11px] text-slate-200">
              {telemetry.ramUsedGb.toFixed(1)} / {telemetry.ramTotalGb} GB
            </div>
            <div className="mt-1 h-6 w-full">
              <Sparkline data={telemetry.ramSeries} color="#818CF8" height={22} />
            </div>
          </div>
        </div>

        {/* CPU */}
        <div className="flex items-center gap-3 lg:col-span-3 lg:border-r lg:border-hud-border/70 lg:pr-3">
          <RadialGauge value={telemetry.cpuPct} color="#22D3EE" label="CPU" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-cyan-300">
                <Cpu className="h-3 w-3" /> PROCESSOR
              </span>
              <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-slate-400">
                <Thermometer className="h-3 w-3 text-amber-400" />
                {telemetry.cpuTempC}°C
              </span>
            </div>
            <div className="truncate font-mono text-[10.5px] text-slate-300">{telemetry.cpuCores}</div>
            <div className="mt-1 h-6 w-full">
              <Sparkline data={telemetry.cpuSeries} color="#22D3EE" height={22} />
            </div>
          </div>
        </div>

        {/* GPU */}
        <div className="flex items-center gap-3 lg:col-span-2 lg:border-r lg:border-hud-border/70 lg:pr-3">
          <RadialGauge value={telemetry.gpuPct} color="#34D399" label="GPU" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-emerald-300">
                <Zap className="h-3 w-3" /> GPU
              </span>
              <span className="font-mono text-[10px] text-slate-400">{telemetry.gpuTempC}°C</span>
            </div>
            <div className="font-mono text-[10.5px] text-slate-300">
              VRAM {telemetry.vramUsedGb.toFixed(1)}/{telemetry.vramTotalGb}G
            </div>
            <div className="mt-1 h-6 w-full">
              <Sparkline data={telemetry.gpuSeries} color="#34D399" height={22} />
            </div>
          </div>
        </div>

        {/* OTHERS (Disk / Net / Latency / Power) */}
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 font-mono text-[10px] lg:col-span-3">
          <div className="flex items-center justify-between rounded-md bg-obsidian-900/75 px-2 py-1">
            <span className="flex items-center gap-1 text-slate-400">
              <HardDrive className="h-3 w-3 text-cyan-400" /> Disk
            </span>
            <span className="font-semibold text-slate-100">{telemetry.diskPct}%</span>
          </div>
          <div className="flex items-center justify-between rounded-md bg-obsidian-900/75 px-2 py-1">
            <span className="flex items-center gap-1 text-slate-400">
              <Network className="h-3 w-3 text-emerald-400" /> Net
            </span>
            <span className="font-semibold text-emerald-300">↓{telemetry.netDownMbps}M</span>
          </div>
          <div className="flex items-center justify-between rounded-md bg-obsidian-900/75 px-2 py-1">
            <span className="flex items-center gap-1 text-slate-400">
              <Wifi className="h-3 w-3 text-indigo-400" /> Model A
            </span>
            <span className="font-semibold text-indigo-300">{telemetry.latencyMs}ms</span>
          </div>
          <div className="flex items-center justify-between rounded-md bg-obsidian-900/75 px-2 py-1">
            <span className="flex items-center gap-1 text-slate-400">
              <BatteryCharging className="h-3 w-3 text-amber-400" /> Power
            </span>
            <span className="font-semibold text-amber-200">{telemetry.batteryPct}% AC</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
