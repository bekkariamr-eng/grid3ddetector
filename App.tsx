
import React, { useState, useEffect } from 'react';
import { DipType, SimulationConfig, SimulationMode } from './types';
import { runSimulation } from './services/simulationService';
import { WaveformChart } from './components/WaveformChart';
import { PhasorDiagram } from './components/PhasorDiagram';
import { RMSChart } from './components/RMSChart';
import { Activity, Settings, Zap, Sliders, ShieldCheck } from 'lucide-react';

const App: React.FC = () => {
  const [config, setConfig] = useState<SimulationConfig>({
    mode: SimulationMode.PRESET,
    type: DipType.A,
    depth: 0.5,
    duration: 0.15,
    manualVectors: {
      a: { mag: 1.0, angle: 0 },
      b: { mag: 1.0, angle: -120 },
      c: { mag: 1.0, angle: 120 }
    }
  });

  const [result, setResult] = useState(() => runSimulation(config));

  useEffect(() => {
    const res = runSimulation(config);
    setResult(res);
  }, [config]);

  const handleTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setConfig((prev) => ({ ...prev, type: e.target.value as DipType }));
  };

  const handleDepthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setConfig((prev) => ({ ...prev, depth: parseFloat(e.target.value) }));
  };
  
  const handleDurationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setConfig((prev) => ({ ...prev, duration: parseFloat(e.target.value) }));
  };

  const handleModeSwitch = (mode: SimulationMode) => {
    setConfig(prev => ({ ...prev, mode }));
  };

  const updateManualVector = (phase: 'a' | 'b' | 'c', key: 'mag' | 'angle', value: number) => {
    setConfig(prev => ({
      ...prev,
      manualVectors: {
        ...prev.manualVectors,
        [phase]: {
          ...prev.manualVectors[phase],
          [key]: value
        }
      }
    }));
  };

  return (
    <div className="min-h-screen bg-slate-100 p-4 md:p-6 font-sans text-slate-800">
      {/* Header */}
      <header className="max-w-7xl mx-auto mb-6 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-indigo-600 rounded-lg shadow-lg shadow-indigo-600/20">
            <Zap className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">Power Quality Lab</h1>
            <p className="text-slate-500 text-sm">Signal Generator & Event Detector</p>
          </div>
        </div>
        <div className="hidden md:block bg-white px-4 py-2 rounded-md border border-slate-200 text-xs text-slate-500">
          Grid Simulator v2.0
        </div>
      </header>

      <main className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT: Generator Controls (The Source) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="bg-slate-50 border-b border-slate-200 p-4 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Settings className="w-5 h-5 text-slate-500" />
                <h2 className="font-semibold text-slate-800">Signal Generator</h2>
              </div>
            </div>

            {/* Mode Tabs */}
            <div className="flex border-b border-slate-200">
              <button 
                onClick={() => handleModeSwitch(SimulationMode.PRESET)}
                className={`flex-1 py-3 text-sm font-medium transition-colors ${config.mode === SimulationMode.PRESET ? 'bg-indigo-50 text-indigo-700 border-b-2 border-indigo-600' : 'text-slate-600 hover:bg-slate-50'}`}
              >
                Preset Scenarios
              </button>
              <button 
                onClick={() => handleModeSwitch(SimulationMode.MANUAL)}
                className={`flex-1 py-3 text-sm font-medium transition-colors ${config.mode === SimulationMode.MANUAL ? 'bg-indigo-50 text-indigo-700 border-b-2 border-indigo-600' : 'text-slate-600 hover:bg-slate-50'}`}
              >
                Manual Injection
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Global Settings */}
              <div className="pb-4 border-b border-slate-100">
                 <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Event Timing</label>
                 <div className="flex justify-between mb-2">
                    <label className="text-sm text-slate-700">Duration</label>
                    <span className="text-xs font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-600">
                      {config.duration.toFixed(2)}s
                    </span>
                  </div>
                  <input 
                    type="range" 
                    min="0.02" 
                    max="0.25" 
                    step="0.01" 
                    value={config.duration} 
                    onChange={handleDurationChange}
                    className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
              </div>

              {config.mode === SimulationMode.PRESET ? (
                <>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">IEC 61000-4-30 Dip Type</label>
                    <select 
                      value={config.type} 
                      onChange={handleTypeChange}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                    >
                      <option value={DipType.A}>Type A (3-Phase Sym)</option>
                      <option value={DipType.B}>Type B (1-Phase)</option>
                      <option value={DipType.C}>Type C (2-Phase)</option>
                      <option value={DipType.D}>Type D (Propagation)</option>
                      <option value={DipType.E}>Type E (2-Phase Gnd)</option>
                      <option value={DipType.F}>Type F (Propagation)</option>
                      <option value={DipType.G}>Type G (Propagation)</option>
                    </select>
                  </div>

                  <div>
                    <div className="flex justify-between mb-2">
                      <label className="text-sm font-medium text-slate-700">Remaining Voltage</label>
                      <span className="text-sm font-mono bg-slate-100 px-2 rounded text-indigo-600">
                        {(config.depth * 100).toFixed(0)}%
                      </span>
                    </div>
                    <input 
                      type="range" 
                      min="0" 
                      max="1" 
                      step="0.05" 
                      value={config.depth} 
                      onChange={handleDepthChange}
                      className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                    />
                  </div>
                </>
              ) : (
                <div className="space-y-5">
                  <p className="text-xs text-slate-500 italic">Manually configure fault vectors (p.u. & deg).</p>
                  
                  {['a', 'b', 'c'].map((phase) => (
                    <div key={phase} className="bg-slate-50 p-3 rounded border border-slate-200">
                      <div className="flex items-center justify-between mb-2">
                        <span className={`text-xs font-bold px-2 py-0.5 rounded text-white ${phase === 'a' ? 'bg-red-500' : phase === 'b' ? 'bg-green-500' : 'bg-blue-500'}`}>
                          Phase {phase.toUpperCase()}
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-[10px] uppercase text-slate-400 font-bold">Mag (p.u.)</label>
                          <div className="flex items-center space-x-2">
                            <input
                              type="range"
                              min="0" max="1.5" step="0.05"
                              value={config.manualVectors[phase as 'a'|'b'|'c'].mag}
                              onChange={(e) => updateManualVector(phase as any, 'mag', parseFloat(e.target.value))}
                              className="flex-grow h-1.5 bg-slate-300 rounded-lg appearance-none cursor-pointer accent-slate-600"
                            />
                            <span className="text-xs font-mono w-8 text-right">{config.manualVectors[phase as 'a'|'b'|'c'].mag.toFixed(2)}</span>
                          </div>
                        </div>
                        <div>
                           <label className="text-[10px] uppercase text-slate-400 font-bold">Angle (deg)</label>
                           <div className="flex items-center space-x-2">
                            <input
                              type="range"
                              min="-180" max="180" step="5"
                              value={config.manualVectors[phase as 'a'|'b'|'c'].angle}
                              onChange={(e) => updateManualVector(phase as any, 'angle', parseFloat(e.target.value))}
                              className="flex-grow h-1.5 bg-slate-300 rounded-lg appearance-none cursor-pointer accent-slate-600"
                            />
                             <span className="text-xs font-mono w-8 text-right">{config.manualVectors[phase as 'a'|'b'|'c'].angle.toFixed(0)}</span>
                           </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT: Analysis & Monitoring (The Detector) */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Waveform Monitor */}
          <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <Activity className="w-5 h-5 text-green-600" />
                <h3 className="font-semibold text-slate-800">Oscilloscope</h3>
              </div>
              <span className="px-2 py-1 bg-slate-100 text-slate-500 text-xs font-mono rounded">
                CH1-3: Voltage
              </span>
            </div>
            <WaveformChart data={result.data} />
          </div>

          {/* Analyzer Panel */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Detector Result */}
            <div className="bg-slate-900 text-white p-6 rounded-xl shadow-lg flex flex-col justify-between relative overflow-hidden">
              <div className="absolute top-0 right-0 p-3 opacity-10">
                <ShieldCheck className="w-32 h-32" />
              </div>
              
              <div>
                <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1">Intelligent Relay</h3>
                <h2 className="text-2xl font-bold text-white mb-4">Event Analysis</h2>
                
                <div className="space-y-4">
                  {/* Classification Result */}
                  <div className="bg-slate-800/60 p-3 rounded border border-slate-700 backdrop-blur-sm">
                    <span className="block text-xs text-slate-400 mb-1">Detected Signature</span>
                    <span className="text-lg font-mono font-bold text-yellow-400">
                      {result.analysis.classification}
                    </span>
                  </div>
                  
                  {/* Sequence Components */}
                  <div className="bg-slate-800/60 p-3 rounded border border-slate-700 backdrop-blur-sm">
                     <span className="block text-xs text-slate-400 mb-2 border-b border-slate-600 pb-1">Symmetrical Components (p.u.)</span>
                     <div className="grid grid-cols-3 gap-2 text-center font-mono text-sm">
                        <div>
                          <div className="text-slate-500 text-[10px]">Pos (V1)</div>
                          <div className="text-blue-400">{result.analysis.sequence.v1.toFixed(2)}</div>
                        </div>
                        <div>
                          <div className="text-slate-500 text-[10px]">Neg (V2)</div>
                          <div className="text-orange-400">{result.analysis.sequence.v2.toFixed(2)}</div>
                        </div>
                        <div>
                          <div className="text-slate-500 text-[10px]">Zero (V0)</div>
                          <div className="text-purple-400">{result.analysis.sequence.v0.toFixed(2)}</div>
                        </div>
                     </div>
                  </div>
                </div>
              </div>
              
              <div className="mt-4 flex justify-between items-end">
                <div className="text-xs text-slate-500">Algorithm Confidence</div>
                <div className="h-1.5 w-24 bg-slate-700 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-green-500" 
                    style={{ width: `${result.analysis.confidence * 100}%` }}
                  ></div>
                </div>
              </div>
            </div>

            {/* Visual Analysis */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col items-center">
              <h3 className="text-sm font-semibold text-slate-500 mb-4 w-full">Phasor Analysis</h3>
              <PhasorDiagram phasors={result.analysis.phasors} width={220} height={220} />
              <div className="w-full mt-4 pt-4 border-t border-slate-100">
                 <RMSChart data={result.analysis.rmsValues} />
              </div>
            </div>

          </div>
        </div>

      </main>
    </div>
  );
};

export default App;
