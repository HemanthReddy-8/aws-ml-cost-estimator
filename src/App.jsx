import { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, ReferenceLine } from 'recharts';
import { Cpu, Zap, TrendingDown, Clock, DollarSign, Sparkles, AlertTriangle, ChevronRight, Info, HelpCircle, BookOpen, ChevronDown } from 'lucide-react';

// ============================================================================
// HARDWARE PERFORMANCE DATABASE
// Scores are approximate, normalized for ML-style workloads.
// CPU score ~ PassMark multi-thread / 1000 (rough proxy for parallel throughput).
// GPU score ~ relative inference throughput on mixed-precision CV/NLP tasks.
// ============================================================================

const LOCAL_CPUS = [
  { id: 'i3-10', label: 'Intel i3 (10th–12th gen)', score: 7, cores: 4 },
  { id: 'i5-10', label: 'Intel i5 (10th–12th gen)', score: 13, cores: 6 },
  { id: 'i5-13', label: 'Intel i5 (13th–14th gen)', score: 19, cores: 10 },
  { id: 'i7-10', label: 'Intel i7 (10th–12th gen)', score: 19, cores: 8 },
  { id: 'i7-13', label: 'Intel i7 (13th–14th gen)', score: 28, cores: 14 },
  { id: 'i9-13', label: 'Intel i9 (13th–14th gen)', score: 36, cores: 16 },
  { id: 'r5', label: 'AMD Ryzen 5 (5000/7000)', score: 20, cores: 6 },
  { id: 'r7', label: 'AMD Ryzen 7 (5000/7000)', score: 26, cores: 8 },
  { id: 'r9', label: 'AMD Ryzen 9 (7000/HX)', score: 42, cores: 12 },
  { id: 'm1', label: 'Apple M1', score: 14, cores: 8 },
  { id: 'm1pro', label: 'Apple M1 Pro / Max', score: 21, cores: 10 },
  { id: 'm2', label: 'Apple M2', score: 16, cores: 8 },
  { id: 'm2pro', label: 'Apple M2 Pro / Max', score: 24, cores: 12 },
  { id: 'm3', label: 'Apple M3', score: 18, cores: 8 },
  { id: 'm3pro', label: 'Apple M3 Pro / Max', score: 28, cores: 12 },
];

const LOCAL_GPUS = [
  { id: 'integrated', label: 'Integrated graphics (no GPU)', score: 1 },
  { id: 'mx', label: 'NVIDIA MX-class (entry mobile)', score: 3 },
  { id: 'gtx1650', label: 'NVIDIA GTX 1650 / 1660 mobile', score: 8 },
  { id: 'rtx3050m', label: 'NVIDIA RTX 3050 mobile', score: 15 },
  { id: 'rtx3060m', label: 'NVIDIA RTX 3060 mobile', score: 25 },
  { id: 'rtx3070m', label: 'NVIDIA RTX 3070 mobile', score: 35 },
  { id: 'rtx3080m', label: 'NVIDIA RTX 3080 mobile', score: 45 },
  { id: 'rtx4050m', label: 'NVIDIA RTX 4050 mobile', score: 22 },
  { id: 'rtx4060m', label: 'NVIDIA RTX 4060 mobile', score: 32 },
  { id: 'rtx4070m', label: 'NVIDIA RTX 4070 mobile', score: 45 },
  { id: 'rtx4080m', label: 'NVIDIA RTX 4080 mobile', score: 65 },
  { id: 'rtx4090m', label: 'NVIDIA RTX 4090 mobile', score: 80 },
  { id: 'rtx3060', label: 'NVIDIA RTX 3060 (desktop)', score: 35 },
  { id: 'rtx3080', label: 'NVIDIA RTX 3080 (desktop)', score: 65 },
  { id: 'rtx3090', label: 'NVIDIA RTX 3090 (desktop)', score: 85 },
  { id: 'rtx4070', label: 'NVIDIA RTX 4070 (desktop)', score: 60 },
  { id: 'rtx4080', label: 'NVIDIA RTX 4080 (desktop)', score: 85 },
  { id: 'rtx4090', label: 'NVIDIA RTX 4090 (desktop)', score: 120 },
  { id: 'm1gpu', label: 'Apple M1 GPU', score: 7 },
  { id: 'm1maxgpu', label: 'Apple M1 Pro/Max GPU', score: 20 },
  { id: 'm2gpu', label: 'Apple M2 GPU', score: 11 },
  { id: 'm2maxgpu', label: 'Apple M2 Pro/Max GPU', score: 30 },
  { id: 'm3maxgpu', label: 'Apple M3 Pro/Max GPU', score: 40 },
];

// AWS on-demand pricing (us-east-1, approximate, USD/hour)
const AWS_CPU_INSTANCES = [
  { id: 't3.medium',  vcpu: 2,  ram: 4,   score: 6,   price: 0.0416, family: 'Burstable' },
  { id: 't3.large',   vcpu: 2,  ram: 8,   score: 7,   price: 0.0832, family: 'Burstable' },
  { id: 't3.xlarge',  vcpu: 4,  ram: 16,  score: 12,  price: 0.1664, family: 'Burstable' },
  { id: 't3.2xlarge', vcpu: 8,  ram: 32,  score: 22,  price: 0.3328, family: 'Burstable' },
  { id: 'm5.large',   vcpu: 2,  ram: 8,   score: 9,   price: 0.0960, family: 'General' },
  { id: 'm5.xlarge',  vcpu: 4,  ram: 16,  score: 17,  price: 0.1920, family: 'General' },
  { id: 'm5.2xlarge', vcpu: 8,  ram: 32,  score: 33,  price: 0.3840, family: 'General' },
  { id: 'm5.4xlarge', vcpu: 16, ram: 64,  score: 62,  price: 0.7680, family: 'General' },
  { id: 'c5.large',   vcpu: 2,  ram: 4,   score: 11,  price: 0.0850, family: 'Compute' },
  { id: 'c5.xlarge',  vcpu: 4,  ram: 8,   score: 21,  price: 0.1700, family: 'Compute' },
  { id: 'c5.2xlarge', vcpu: 8,  ram: 16,  score: 41,  price: 0.3400, family: 'Compute' },
  { id: 'c5.4xlarge', vcpu: 16, ram: 32,  score: 78,  price: 0.6800, family: 'Compute' },
  { id: 'c5.9xlarge', vcpu: 36, ram: 72,  score: 165, price: 1.5300, family: 'Compute' },
  { id: 'c6i.xlarge', vcpu: 4,  ram: 8,   score: 24,  price: 0.1700, family: 'Compute (gen)' },
  { id: 'c6i.4xlarge',vcpu: 16, ram: 32,  score: 90,  price: 0.6800, family: 'Compute (gen)' },
];

const AWS_GPU_INSTANCES = [
  { id: 'g4dn.xlarge',   vcpu: 4,  ram: 16,  gpu: '1× T4 (16GB)',   gpuScore: 50,   price: 0.526,  family: 'Inference' },
  { id: 'g4dn.2xlarge',  vcpu: 8,  ram: 32,  gpu: '1× T4 (16GB)',   gpuScore: 50,   price: 0.752,  family: 'Inference' },
  { id: 'g4dn.4xlarge',  vcpu: 16, ram: 64,  gpu: '1× T4 (16GB)',   gpuScore: 50,   price: 1.204,  family: 'Inference' },
  { id: 'g4dn.12xlarge', vcpu: 48, ram: 192, gpu: '4× T4 (64GB)',   gpuScore: 195,  price: 3.912,  family: 'Inference' },
  { id: 'g5.xlarge',     vcpu: 4,  ram: 16,  gpu: '1× A10G (24GB)', gpuScore: 110,  price: 1.006,  family: 'Train/Infer' },
  { id: 'g5.2xlarge',    vcpu: 8,  ram: 32,  gpu: '1× A10G (24GB)', gpuScore: 110,  price: 1.212,  family: 'Train/Infer' },
  { id: 'g5.4xlarge',    vcpu: 16, ram: 64,  gpu: '1× A10G (24GB)', gpuScore: 110,  price: 1.624,  family: 'Train/Infer' },
  { id: 'g5.12xlarge',   vcpu: 48, ram: 192, gpu: '4× A10G (96GB)', gpuScore: 425,  price: 5.672,  family: 'Train/Infer' },
  { id: 'p3.2xlarge',    vcpu: 8,  ram: 61,  gpu: '1× V100 (16GB)', gpuScore: 130,  price: 3.060,  family: 'Training' },
  { id: 'p3.8xlarge',    vcpu: 32, ram: 244, gpu: '4× V100 (64GB)', gpuScore: 510,  price: 12.240, family: 'Training' },
  { id: 'p4d.24xlarge',  vcpu: 96, ram: 1152,gpu: '8× A100 (320GB)',gpuScore: 1600, price: 32.770, family: 'Heavy training' },
  { id: 'p5.48xlarge',   vcpu: 192,ram: 2048,gpu: '8× H100 (640GB)',gpuScore: 3500, price: 98.320, family: 'Frontier' },
];

// ============================================================================
// COMPONENT
// ============================================================================

export default function App() {
  const [mode, setMode] = useState('cpu');
  const [cpuId, setCpuId] = useState('i5-13');
  const [gpuId, setGpuId] = useState('rtx3060m');
  const [ramGB, setRamGB] = useState(16);
  const [timePerUnit, setTimePerUnit] = useState(2.5);
  const [unitLabel, setUnitLabel] = useState('image');
  const [numUnits, setNumUnits] = useState(1000);
  const [customMode, setCustomMode] = useState(false);
  const [customScore, setCustomScore] = useState(20);

  // Default selected AWS instances per mode — 5 sensible options each
  const DEFAULT_CPU_IDS = ['t3.medium', 't3.xlarge', 'm5.xlarge', 'c5.xlarge', 'c5.4xlarge'];
  const DEFAULT_GPU_IDS = ['g4dn.xlarge', 'g4dn.4xlarge', 'g5.xlarge', 'g5.2xlarge', 'p3.2xlarge'];
  const [selectedCpuIds, setSelectedCpuIds] = useState(new Set(DEFAULT_CPU_IDS));
  const [selectedGpuIds, setSelectedGpuIds] = useState(new Set(DEFAULT_GPU_IDS));

  const selectedIds = mode === 'cpu' ? selectedCpuIds : selectedGpuIds;
  const setSelectedIds = mode === 'cpu' ? setSelectedCpuIds : setSelectedGpuIds;

  const toggleInstance = (id) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const localScore = useMemo(() => {
    if (customMode) return Number(customScore) || 1;
    if (mode === 'cpu') {
      return LOCAL_CPUS.find(c => c.id === cpuId)?.score || 10;
    }
    return LOCAL_GPUS.find(g => g.id === gpuId)?.score || 10;
  }, [mode, cpuId, gpuId, customMode, customScore]);

  const totalLocalSeconds = Number(timePerUnit) * Number(numUnits);

  const instances = mode === 'cpu' ? AWS_CPU_INSTANCES : AWS_GPU_INSTANCES;
  const visibleInstances = instances.filter(i => selectedIds.has(i.id));

  const results = useMemo(() => {
    return visibleInstances.map(inst => {
      const instScore = mode === 'cpu' ? inst.score : inst.gpuScore;
      const speedup = instScore / localScore;
      const awsTimePerUnit = Number(timePerUnit) / speedup;
      const awsTotalSeconds = awsTimePerUnit * Number(numUnits);
      const awsTotalHours = awsTotalSeconds / 3600;
      const totalCost = awsTotalHours * inst.price;
      const costPer1K = (totalCost / Number(numUnits)) * 1000;
      const costPerHourOfWork = inst.price; // baseline
      return {
        ...inst,
        speedup,
        awsTimePerUnit,
        awsTotalSeconds,
        awsTotalHours,
        totalCost,
        costPer1K,
        costPerHourOfWork,
        ramOK: !ramGB || inst.ram >= ramGB * 0.5, // soft check
      };
    });
  }, [visibleInstances, localScore, timePerUnit, numUnits, ramGB, mode]);

  const cheapest = useMemo(() => {
    return [...results].sort((a, b) => a.totalCost - b.totalCost)[0];
  }, [results]);

  const fastest = useMemo(() => {
    return [...results].sort((a, b) => a.awsTotalSeconds - b.awsTotalSeconds)[0];
  }, [results]);

  const bestValue = useMemo(() => {
    // Best value = lowest cost × time product (Pareto-ish)
    return [...results].sort(
      (a, b) => (a.totalCost * a.awsTotalSeconds) - (b.totalCost * b.awsTotalSeconds)
    )[0];
  }, [results]);

  const chartData = results.map(r => ({
    name: r.id.replace(/^.*\./, '').replace('xlarge', 'XL'),
    fullName: r.id,
    cost: Number(r.totalCost.toFixed(4)),
    isCheap: r.id === cheapest.id,
    isBest: r.id === bestValue.id,
  }));

  // Optimization insights
  const insights = useMemo(() => {
    if (!cheapest) return [];
    const tips = [];
    if (mode === 'cpu' && localScore < 15) {
      tips.push({
        kind: 'opportunity',
        text: 'Your local CPU is modest. Even a small AWS c5.xlarge could finish this 2-4× faster. Renting compute is often more economical than long waits.',
      });
    }
    if (mode === 'cpu' && totalLocalSeconds > 3600) {
      tips.push({
        kind: 'opportunity',
        text: `Your job takes ${(totalLocalSeconds / 3600).toFixed(1)}h locally. Moving to a GPU instance (g4dn.xlarge or g5.xlarge) could shrink this to minutes for CV/DL workloads.`,
      });
    }
    if (mode === 'gpu' && localScore >= 60) {
      tips.push({
        kind: 'good',
        text: 'You have strong local GPU hardware. AWS only becomes worthwhile for jobs requiring more VRAM, multi-GPU parallelism, or 24/7 production serving.',
      });
    }
    if (cheapest.totalCost < 0.10) {
      tips.push({
        kind: 'good',
        text: `Cheapest run is under $0.10. Burst this to ${cheapest.id} instead of waiting on the laptop — the electricity and time cost more.`,
      });
    }
    if (mode === 'gpu' && cheapest.totalCost > 5) {
      tips.push({
        kind: 'warning',
        text: `Even cheapest GPU run is $${cheapest.totalCost.toFixed(2)}. Consider Spot instances (60-90% off), batch optimization, or smaller models/distillation.`,
      });
    }
    if (Number(timePerUnit) > 10 && mode === 'cpu') {
      tips.push({
        kind: 'opportunity',
        text: `${timePerUnit}s per ${unitLabel} on CPU is heavy. This is almost always a GPU job. Switch the toggle above and compare.`,
      });
    }
    if (tips.length === 0) {
      tips.push({
        kind: 'good',
        text: 'Your workload fits this hardware profile well. Pick the recommended instance for the best speed/cost balance.',
      });
    }
    return tips;
  }, [mode, localScore, totalLocalSeconds, cheapest, timePerUnit, unitLabel]);

  return (
    <div className="min-h-screen text-zinc-100 font-sans relative overflow-hidden" style={{ backgroundColor: '#0a0a0c' }}>
      {/* Atmospheric layers */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 80% 50% at 85% 0%, rgba(251, 191, 36, 0.08), transparent 60%), radial-gradient(ellipse 60% 50% at 10% 100%, rgba(56, 189, 248, 0.05), transparent 60%)',
        }}
      />
      {/* Top accent line */}
      <div className="fixed top-0 left-0 right-0 h-px pointer-events-none" style={{
        background: 'linear-gradient(to right, transparent, rgba(251, 191, 36, 0.3) 20%, rgba(251, 191, 36, 0.4) 50%, rgba(251, 191, 36, 0.3) 80%, transparent)',
      }} />

      <div className="relative max-w-7xl mx-auto px-6 py-10">
        {/* HEADER */}
        <header className="mb-10 border-b border-zinc-800 pb-8">
          <div className="flex items-center gap-2 text-xs tracking-[0.2em] text-amber-400/80 mb-3 font-mono uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            ML Compute Cost Translator
          </div>
          <h1 className="font-serif text-5xl md:text-6xl font-light tracking-tight mb-3">
            From your laptop <span className="italic text-amber-400">to the cloud.</span>
          </h1>
          <p className="text-zinc-400 max-w-2xl leading-relaxed">
            Tell us what your code does on your machine. We'll estimate what it would cost — and how long it would take — on every relevant AWS instance. Built for AI/ML engineers who need to know <span className="text-zinc-200">before</span> the bill arrives.
          </p>
        </header>

        {/* HOW TO USE GUIDE */}
        <HowToGuide />

        {/* MODE TOGGLE */}
        <div className="flex items-center gap-1 mb-8 bg-zinc-900 border border-zinc-800 rounded-lg p-1 w-fit">
          <button
            onClick={() => setMode('cpu')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-medium transition-all ${
              mode === 'cpu' ? 'bg-amber-400 text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Cpu className="w-4 h-4" /> CPU workload
          </button>
          <button
            onClick={() => setMode('gpu')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-medium transition-all ${
              mode === 'gpu' ? 'bg-amber-400 text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Zap className="w-4 h-4" /> GPU workload
          </button>
        </div>

        {/* INPUTS */}
        <div className="grid md:grid-cols-2 gap-6 mb-10">
          {/* LOCAL HARDWARE */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-serif text-2xl">Your machine</h2>
              <label className="flex items-center gap-2 text-xs text-zinc-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={customMode}
                  onChange={(e) => setCustomMode(e.target.checked)}
                  className="accent-amber-400"
                />
                Custom score
              </label>
            </div>

            {!customMode ? (
              <div className="space-y-4">
                {mode === 'cpu' ? (
                  <div>
                    <label className="text-xs uppercase tracking-wider text-zinc-500 mb-1.5 block font-mono flex items-center gap-1.5">
                      CPU model
                      <FieldHint>
                        <strong className="text-zinc-200">Where to find it:</strong>
                        <ul className="mt-1 space-y-0.5 text-zinc-400">
                          <li>• <span className="text-zinc-300">Windows:</span> Task Manager → Performance → CPU</li>
                          <li>• <span className="text-zinc-300">macOS:</span>  → About This Mac → Chip</li>
                          <li>• <span className="text-zinc-300">Linux:</span> run <code className="text-amber-400">lscpu</code> or <code className="text-amber-400">cat /proc/cpuinfo</code></li>
                        </ul>
                        <p className="mt-2 text-zinc-400">Pick the closest match. Generation matters more than exact SKU.</p>
                      </FieldHint>
                    </label>
                    <select
                      value={cpuId}
                      onChange={(e) => setCpuId(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-3 py-2.5 text-sm focus:outline-none focus:border-amber-400 transition"
                    >
                      {LOCAL_CPUS.map(c => (
                        <option key={c.id} value={c.id}>{c.label}</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="text-xs uppercase tracking-wider text-zinc-500 mb-1.5 block font-mono flex items-center gap-1.5">
                      GPU model
                      <FieldHint>
                        <strong className="text-zinc-200">Where to find it:</strong>
                        <ul className="mt-1 space-y-0.5 text-zinc-400">
                          <li>• <span className="text-zinc-300">Windows:</span> Task Manager → Performance → GPU</li>
                          <li>• <span className="text-zinc-300">macOS:</span>  → About This Mac → Graphics</li>
                          <li>• <span className="text-zinc-300">NVIDIA:</span> run <code className="text-amber-400">nvidia-smi</code></li>
                        </ul>
                        <p className="mt-2 text-zinc-400">"Mobile" = laptop GPU (lower TDP). Desktop GPUs of the same name run ~30-50% faster.</p>
                      </FieldHint>
                    </label>
                    <select
                      value={gpuId}
                      onChange={(e) => setGpuId(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-3 py-2.5 text-sm focus:outline-none focus:border-amber-400 transition"
                    >
                      {LOCAL_GPUS.map(g => (
                        <option key={g.id} value={g.id}>{g.label}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="text-xs uppercase tracking-wider text-zinc-500 mb-1.5 block font-mono flex items-center gap-1.5">
                    RAM (GB)
                    <FieldHint>
                      <p className="text-zinc-400">Total system RAM. Used to flag AWS instances that may not have enough memory for your workload.</p>
                      <p className="mt-2 text-zinc-400">Quick check: <code className="text-amber-400">free -g</code> (Linux), Task Manager (Win), About This Mac (macOS).</p>
                    </FieldHint>
                  </label>
                  <input
                    type="number"
                    value={ramGB}
                    onChange={(e) => setRamGB(Number(e.target.value))}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-3 py-2.5 text-sm focus:outline-none focus:border-amber-400 transition font-mono"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="text-xs uppercase tracking-wider text-zinc-500 mb-1.5 block font-mono flex items-center gap-1.5">
                    Performance score (relative)
                    <FieldHint>
                      <p className="text-zinc-400">Use this if your hardware isn't in the dropdown, or you want to plug in a real benchmark.</p>
                      <p className="mt-2 text-zinc-200 font-medium">CPU reference points:</p>
                      <ul className="text-zinc-400 text-[11px]">
                        <li>• i3 (10th-12th gen) ≈ 7</li>
                        <li>• i5 (13th-14th gen) ≈ 19</li>
                        <li>• M2 Pro ≈ 24, Ryzen 9 ≈ 42</li>
                      </ul>
                      <p className="mt-2 text-zinc-200 font-medium">GPU reference points:</p>
                      <ul className="text-zinc-400 text-[11px]">
                        <li>• Apple M1 GPU ≈ 7</li>
                        <li>• RTX 3060 mobile ≈ 25</li>
                        <li>• RTX 4090 desktop ≈ 120</li>
                      </ul>
                      <p className="mt-2 text-zinc-400">Have a PassMark-multi score? Divide by 1000.</p>
                    </FieldHint>
                  </label>
                  <input
                    type="number"
                    value={customScore}
                    onChange={(e) => setCustomScore(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-3 py-2.5 text-sm focus:outline-none focus:border-amber-400 transition font-mono"
                  />
                  <p className="text-xs text-zinc-500 mt-1.5 leading-relaxed">
                    Higher = faster. For reference: i5 13th gen ≈ 19, M2 Pro ≈ 24, RTX 3060 mobile ≈ 25, RTX 4090 desktop ≈ 120.
                  </p>
                </div>
              </div>
            )}

            <div className="mt-5 pt-4 border-t border-zinc-800 flex items-center justify-between text-xs">
              <span className="text-zinc-500 font-mono uppercase tracking-wider">Local score</span>
              <span className="font-mono text-amber-400 text-lg">{localScore.toFixed(1)}</span>
            </div>
          </div>

          {/* WORKLOAD */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
            <h2 className="font-serif text-2xl mb-5">Your workload</h2>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs uppercase tracking-wider text-zinc-500 mb-1.5 block font-mono flex items-center gap-1.5">
                    Time per unit (sec)
                    <FieldHint>
                      <strong className="text-zinc-200">How to measure:</strong>
                      <pre className="mt-1 p-2 bg-zinc-950 rounded text-[11px] text-amber-400 overflow-x-auto"><code>{`import time
start = time.time()
model.predict(image)
print(time.time() - start)`}</code></pre>
                      <p className="mt-2 text-zinc-400">Or use <code className="text-amber-400">%timeit</code> in Jupyter, or <code className="text-amber-400">time python script.py</code> in shell.</p>
                      <p className="mt-1 text-zinc-400">Run 5-10 times, use the average.</p>
                    </FieldHint>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={timePerUnit}
                    onChange={(e) => setTimePerUnit(Number(e.target.value))}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-3 py-2.5 text-sm focus:outline-none focus:border-amber-400 transition font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-wider text-zinc-500 mb-1.5 block font-mono flex items-center gap-1.5">
                    Unit name
                    <FieldHint>
                      <p className="text-zinc-400">Whatever you're processing one of at a time. Just a label — doesn't affect math.</p>
                      <ul className="mt-2 space-y-0.5 text-zinc-400">
                        <li>• <span className="text-zinc-300">image</span> — CV inference</li>
                        <li>• <span className="text-zinc-300">batch</span> — training step</li>
                        <li>• <span className="text-zinc-300">token</span> — LLM generation</li>
                        <li>• <span className="text-zinc-300">epoch</span> — full training pass</li>
                      </ul>
                    </FieldHint>
                  </label>
                  <select
                    value={unitLabel}
                    onChange={(e) => setUnitLabel(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-3 py-2.5 text-sm focus:outline-none focus:border-amber-400 transition"
                  >
                    <option>image</option>
                    <option>sample</option>
                    <option>batch</option>
                    <option>token</option>
                    <option>iteration</option>
                    <option>epoch</option>
                    <option>request</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs uppercase tracking-wider text-zinc-500 mb-1.5 block font-mono flex items-center gap-1.5">
                  Number of {unitLabel}s to process
                  <FieldHint>
                    <p className="text-zinc-400">How many units total in your full job?</p>
                    <ul className="mt-2 space-y-0.5 text-zinc-400">
                      <li>• Inference on dataset → number of samples (e.g. <code className="text-amber-400">len(test_set)</code>)</li>
                      <li>• Training → epochs × steps_per_epoch</li>
                      <li>• Production serving → expected requests/day or /month</li>
                    </ul>
                    <p className="mt-2 text-zinc-400">For 24/7 serving estimates, use 86,400 × seconds_in_period.</p>
                  </FieldHint>
                </label>
                <input
                  type="number"
                  value={numUnits}
                  onChange={(e) => setNumUnits(Number(e.target.value))}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-3 py-2.5 text-sm focus:outline-none focus:border-amber-400 transition font-mono"
                />
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-zinc-800 grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-zinc-500 font-mono uppercase tracking-wider mb-1">Local total</div>
                <div className="font-mono text-zinc-100 text-lg">{formatDuration(totalLocalSeconds)}</div>
              </div>
              <div>
                <div className="text-zinc-500 font-mono uppercase tracking-wider mb-1">Throughput</div>
                <div className="font-mono text-zinc-100 text-lg">
                  {(1 / Number(timePerUnit)).toFixed(2)} <span className="text-zinc-500 text-xs">/s</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* INSTANCE PICKER */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 mb-10">
          <div className="flex items-start justify-between mb-5 gap-4 flex-wrap">
            <div>
              <h2 className="font-serif text-2xl">Pick AWS instances to compare</h2>
              <p className="text-zinc-500 text-sm mt-1">
                Choose 4–5 you're actually considering. <span className="text-zinc-300">{selectedIds.size} selected.</span>
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono">
              <button
                onClick={() => setSelectedIds(new Set((mode === 'cpu' ? DEFAULT_CPU_IDS : DEFAULT_GPU_IDS)))}
                className="px-3 py-1.5 border border-zinc-700 rounded-md hover:border-amber-400 hover:text-amber-400 transition text-zinc-400"
              >
                Reset to defaults
              </button>
              <button
                onClick={() => setSelectedIds(new Set())}
                className="px-3 py-1.5 border border-zinc-700 rounded-md hover:border-red-400 hover:text-red-400 transition text-zinc-400"
              >
                Clear all
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
            {instances.map(inst => {
              const checked = selectedIds.has(inst.id);
              return (
                <button
                  key={inst.id}
                  onClick={() => toggleInstance(inst.id)}
                  className={`text-left p-3 rounded-md border transition ${
                    checked
                      ? 'bg-amber-400/10 border-amber-400/40 text-zinc-100'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-600'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-sm">{inst.id}</span>
                    <span className={`w-3.5 h-3.5 rounded-sm border flex-shrink-0 mt-0.5 flex items-center justify-center ${
                      checked ? 'bg-amber-400 border-amber-400' : 'border-zinc-600'
                    }`}>
                      {checked && <svg className="w-2.5 h-2.5 text-zinc-950" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.7 5.3a1 1 0 010 1.4l-8 8a1 1 0 01-1.4 0l-4-4a1 1 0 011.4-1.4L8 12.6l7.3-7.3a1 1 0 011.4 0z" clipRule="evenodd" /></svg>}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-500 font-mono mt-1">
                    ${inst.price.toFixed(3)}/hr · {mode === 'cpu' ? `${inst.vcpu}vCPU·${inst.ram}GB` : inst.gpu}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {results.length === 0 ? (
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-10 text-center mb-10">
            <p className="text-zinc-400">Pick at least one AWS instance above to see cost estimates.</p>
          </div>
        ) : (
          <>

        {/* RECOMMENDATIONS */}
        <div className="grid md:grid-cols-3 gap-4 mb-10">
          <RecCard
            label="Cheapest run"
            icon={<DollarSign className="w-4 h-4" />}
            instance={cheapest}
            value={`$${cheapest.totalCost.toFixed(4)}`}
            sub={`${cheapest.id} · ${formatDuration(cheapest.awsTotalSeconds)}`}
            accent="emerald"
          />
          <RecCard
            label="Best value"
            icon={<Sparkles className="w-4 h-4" />}
            instance={bestValue}
            value={`$${bestValue.totalCost.toFixed(4)}`}
            sub={`${bestValue.id} · ${formatDuration(bestValue.awsTotalSeconds)}`}
            accent="amber"
            highlighted
          />
          <RecCard
            label="Fastest run"
            icon={<Clock className="w-4 h-4" />}
            instance={fastest}
            value={formatDuration(fastest.awsTotalSeconds)}
            sub={`${fastest.id} · $${fastest.totalCost.toFixed(4)}`}
            accent="sky"
          />
        </div>

        {/* CHART */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 mb-10">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-serif text-2xl">Total cost across AWS instances</h2>
              <p className="text-zinc-500 text-sm mt-1">
                Estimated cost (USD) to process {numUnits.toLocaleString()} {unitLabel}s on each instance.
              </p>
            </div>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 30 }}>
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#a1a1aa', fontSize: 11, fontFamily: 'monospace' }}
                  axisLine={{ stroke: '#27272a' }}
                  tickLine={false}
                  angle={-30}
                  textAnchor="end"
                  height={60}
                />
                <YAxis
                  tick={{ fill: '#a1a1aa', fontSize: 11, fontFamily: 'monospace' }}
                  axisLine={{ stroke: '#27272a' }}
                  tickLine={false}
                  tickFormatter={(v) => `$${v}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#18181b',
                    border: '1px solid #3f3f46',
                    borderRadius: '6px',
                    fontFamily: 'monospace',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [`$${Number(value).toFixed(4)}`, 'Total cost']}
                  labelFormatter={(_, payload) => payload[0]?.payload?.fullName || ''}
                />
                <Bar dataKey="cost" radius={[3, 3, 0, 0]}>
                  {chartData.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={entry.isBest ? '#fbbf24' : entry.isCheap ? '#34d399' : '#52525b'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center gap-5 mt-3 text-xs font-mono text-zinc-500">
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 bg-amber-400" /> Best value</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 bg-emerald-400" /> Cheapest</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 bg-zinc-600" /> Other options</span>
          </div>
        </div>

        {/* PER-INSTANCE BREAKDOWN */}
        <div className="mb-10">
          <div className="mb-5">
            <h2 className="font-serif text-2xl">For each instance you picked</h2>
            <p className="text-zinc-500 text-sm mt-1">
              How long your job runs on it, the hourly rate, and what you actually pay.
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {results.map(r => {
              const isBest = r.id === bestValue.id;
              const isCheap = r.id === cheapest.id;
              const isFast = r.id === fastest.id;
              return (
                <div
                  key={r.id}
                  className={`relative rounded-xl border p-5 transition ${
                    isBest ? 'bg-amber-400/[0.06] border-amber-400/40' : 'bg-zinc-900 border-zinc-800'
                  }`}
                >
                  {/* Tags */}
                  <div className="absolute top-4 right-4 flex gap-1.5">
                    {isBest && <span className="text-[10px] px-2 py-0.5 bg-amber-400 text-zinc-950 rounded font-mono tracking-wider uppercase">Best value</span>}
                    {isCheap && !isBest && <span className="text-[10px] px-2 py-0.5 bg-emerald-400 text-zinc-950 rounded font-mono tracking-wider uppercase">Cheapest</span>}
                    {isFast && !isBest && !isCheap && <span className="text-[10px] px-2 py-0.5 bg-sky-400 text-zinc-950 rounded font-mono tracking-wider uppercase">Fastest</span>}
                  </div>

                  {/* Instance name */}
                  <div className="mb-4">
                    <div className="font-mono text-lg text-zinc-100">{r.id}</div>
                    <div className="text-xs text-zinc-500 mt-0.5">
                      {r.family} · {mode === 'cpu' ? `${r.vcpu} vCPU · ${r.ram}GB RAM` : `${r.gpu} · ${r.vcpu} vCPU · ${r.ram}GB RAM`}
                    </div>
                  </div>

                  {/* Three key numbers */}
                  <div className="grid grid-cols-3 gap-3 mb-4">
                    <Metric
                      icon={<Clock className="w-3.5 h-3.5" />}
                      label="Time"
                      value={formatDuration(r.awsTotalSeconds)}
                      sub={r.awsTimePerUnit < 0.01 ? `${(r.awsTimePerUnit * 1000).toFixed(1)}ms/${unitLabel}` : `${r.awsTimePerUnit.toFixed(2)}s/${unitLabel}`}
                    />
                    <Metric
                      icon={<DollarSign className="w-3.5 h-3.5" />}
                      label="Rate"
                      value={`$${r.price.toFixed(3)}`}
                      sub="per hour"
                    />
                    <Metric
                      icon={<Zap className="w-3.5 h-3.5" />}
                      label="Speedup"
                      value={`${r.speedup.toFixed(1)}×`}
                      sub={r.speedup >= 1 ? 'vs your machine' : 'slower'}
                      accent={r.speedup >= 1 ? 'emerald' : 'red'}
                    />
                  </div>

                  {/* Total */}
                  <div className="pt-4 border-t border-zinc-800 flex items-baseline justify-between">
                    <span className="text-xs uppercase tracking-wider font-mono text-zinc-500">Total cost</span>
                    <div className="text-right">
                      <div className="font-serif text-2xl text-zinc-100">${r.totalCost.toFixed(4)}</div>
                      <div className="text-[11px] text-zinc-500 font-mono">${r.costPer1K.toFixed(4)} per 1K {unitLabel}s</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* INSIGHTS */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 mb-10">
          <h2 className="font-serif text-2xl mb-5 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" /> Optimization insights
          </h2>
          <div className="space-y-3">
            {insights.map((tip, i) => (
              <div
                key={i}
                className={`flex gap-3 p-4 rounded-lg border ${
                  tip.kind === 'opportunity'
                    ? 'border-amber-400/20 bg-amber-400/[0.04]'
                    : tip.kind === 'warning'
                    ? 'border-red-400/20 bg-red-400/[0.04]'
                    : 'border-emerald-400/20 bg-emerald-400/[0.04]'
                }`}
              >
                <div className="mt-0.5">
                  {tip.kind === 'opportunity' && <TrendingDown className="w-4 h-4 text-amber-400" />}
                  {tip.kind === 'warning' && <AlertTriangle className="w-4 h-4 text-red-400" />}
                  {tip.kind === 'good' && <ChevronRight className="w-4 h-4 text-emerald-400" />}
                </div>
                <p className="text-sm text-zinc-300 leading-relaxed">{tip.text}</p>
              </div>
            ))}
          </div>
        </div>
          </>
        )}

        {/* DISCLAIMER */}
        <div className="text-xs text-zinc-500 leading-relaxed flex gap-3 border-t border-zinc-800 pt-6">
          <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <div>
            <p className="mb-1.5"><span className="text-zinc-300">How estimates are made.</span> We use a relative performance score for each hardware profile (proxy for PassMark-multi on CPU; relative ML throughput on GPU) and assume your code scales linearly with that score. AWS prices are on-demand <span className="text-zinc-400">us-east-1</span> rates and may change.</p>
            <p>Real numbers will vary with workload type (IO-bound vs compute-bound), framework (CUDA vs MPS vs CPU-only), batch size, memory bandwidth, and library tuning. Use these estimates as a <span className="text-zinc-300">budgeting starting point</span>, not a contract. Spot instances can cut GPU costs 60-90%.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// HELPERS
// ============================================================================

function formatDuration(seconds) {
  if (seconds < 1) return `${(seconds * 1000).toFixed(0)}ms`;
  if (seconds < 60) return `${seconds.toFixed(1)}s`;
  if (seconds < 3600) return `${(seconds / 60).toFixed(1)}m`;
  if (seconds < 86400) return `${(seconds / 3600).toFixed(2)}h`;
  return `${(seconds / 86400).toFixed(1)}d`;
}

// Small metric pill used inside per-instance breakdown cards
function Metric({ icon, label, value, sub, accent }) {
  const valueColor = accent === 'emerald' ? 'text-emerald-400' : accent === 'red' ? 'text-red-400' : 'text-zinc-100';
  return (
    <div className="bg-zinc-950/50 border border-zinc-800 rounded-md p-2.5">
      <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-zinc-500 font-mono mb-1">
        {icon} {label}
      </div>
      <div className={`font-mono text-base ${valueColor} leading-tight`}>{value}</div>
      <div className="text-[10px] text-zinc-500 font-mono mt-0.5">{sub}</div>
    </div>
  );
}

function RecCard({ label, icon, value, sub, accent, highlighted }) {
  const accentClasses = {
    emerald: 'text-emerald-400 border-emerald-400/20',
    amber: 'text-amber-400 border-amber-400/30',
    sky: 'text-sky-400 border-sky-400/20',
  };
  return (
    <div
      className={`relative rounded-xl p-5 border ${
        highlighted ? 'bg-amber-400/[0.06] border-amber-400/40' : 'bg-zinc-900 border-zinc-800'
      }`}
    >
      <div className={`flex items-center gap-2 text-xs uppercase tracking-wider font-mono ${accentClasses[accent].split(' ')[0]} mb-3`}>
        {icon} {label}
      </div>
      <div className="font-serif text-3xl mb-1 text-zinc-100">{value}</div>
      <div className="text-xs text-zinc-500 font-mono">{sub}</div>
    </div>
  );
}

// Hover tooltip for individual field instructions
function FieldHint({ children }) {
  const [open, setOpen] = useState(false);
  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onClick={() => setOpen(o => !o)}
    >
      <HelpCircle className="w-3.5 h-3.5 text-zinc-600 hover:text-amber-400 transition cursor-help" />
      {open && (
        <span className="absolute left-5 top-0 z-50 w-72 p-3 bg-zinc-950 border border-zinc-700 rounded-lg shadow-2xl shadow-black/50 text-[11px] font-sans normal-case tracking-normal leading-relaxed text-zinc-300">
          {children}
        </span>
      )}
    </span>
  );
}

// Top-of-page "How to use" expandable guide
function HowToGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-8 bg-zinc-900/60 border border-zinc-800 rounded-xl overflow-hidden backdrop-blur-sm">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-5 hover:bg-zinc-800/30 transition group"
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-md bg-amber-400/10 border border-amber-400/30 flex items-center justify-center">
            <BookOpen className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-left">
            <div className="font-serif text-lg text-zinc-100">How to use this tool</div>
            <div className="text-xs text-zinc-500">A 4-step walkthrough · tap any  <HelpCircle className="w-3 h-3 inline -mt-0.5" /> icon for field details</div>
          </div>
        </div>
        <ChevronDown className={`w-5 h-5 text-zinc-500 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="px-5 pb-6 grid md:grid-cols-2 gap-5 border-t border-zinc-800 pt-5">
          <GuideStep
            num="01"
            title="Pick your workload type"
            body="Choose CPU if your code runs on the processor (data prep, classical ML, small models). Choose GPU if it uses CUDA, MPS, or any accelerator. If unsure: did you install PyTorch/TF with GPU support? Then GPU."
          />
          <GuideStep
            num="02"
            title="Identify your hardware"
            body={
              <>
                Find your CPU/GPU model and select the closest match.{' '}
                <span className="text-zinc-300">Quick commands:</span>{' '}
                <code className="text-amber-400">lscpu</code> (Linux),{' '}
                <code className="text-amber-400">nvidia-smi</code> (NVIDIA GPU), or check Task Manager / About This Mac.
              </>
            }
          />
          <GuideStep
            num="03"
            title="Measure your code's runtime"
            body={
              <>
                Time one unit of work (one image, batch, request, etc.) using{' '}
                <code className="text-amber-400">time.time()</code> or{' '}
                <code className="text-amber-400">%timeit</code>. Average 5-10 runs. Then enter how many units the full job needs.
              </>
            }
            code={`import time
start = time.time()
output = model(input)
elapsed = time.time() - start
print(f"{elapsed:.3f}s per unit")`}
          />
          <GuideStep
            num="04"
            title="Read the results"
            body="The 3 cards show your best options: cheapest, best value (cost × time balance), and fastest. The table shows speedup vs your machine, runtime, and total cost. The insights at the bottom flag optimization opportunities."
          />
        </div>
      )}
    </div>
  );
}

function GuideStep({ num, title, body, code }) {
  return (
    <div>
      <div className="flex items-baseline gap-3 mb-2">
        <span className="font-mono text-xs text-amber-400">{num}</span>
        <h3 className="font-serif text-base text-zinc-100">{title}</h3>
      </div>
      <p className="text-sm text-zinc-400 leading-relaxed ml-8">{body}</p>
      {code && (
        <pre className="ml-8 mt-2 p-3 bg-zinc-950 border border-zinc-800 rounded-md text-[11px] text-amber-400/90 overflow-x-auto font-mono leading-relaxed"><code>{code}</code></pre>
      )}
    </div>
  );
}
