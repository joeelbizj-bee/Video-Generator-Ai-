
import React, { useState, useEffect, useCallback } from 'react';
import { 
  Play, 
  History, 
  Settings, 
  Plus, 
  Sparkles, 
  Video, 
  AlertCircle, 
  Loader2, 
  ChevronRight,
  Download,
  Trash2,
  Key
} from 'lucide-react';
import { GeminiService } from './services/geminiService';
import { VideoJob } from './types';

// Components
const Sidebar = ({ activeTab, setActiveTab }: { activeTab: string, setActiveTab: (t: string) => void }) => (
  <aside className="w-20 md:w-64 border-r border-gray-800 h-screen sticky top-0 flex flex-col items-center md:items-stretch bg-gray-950 p-4">
    <div className="flex items-center gap-3 mb-10 px-2">
      <div className="p-2 bg-purple-600 rounded-lg">
        <Video className="w-6 h-6 text-white" />
      </div>
      <span className="text-xl font-bold hidden md:block">VeoFlow</span>
    </div>
    
    <nav className="flex-1 space-y-2 w-full">
      <button 
        onClick={() => setActiveTab('create')}
        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'create' ? 'bg-purple-600/10 text-purple-400 border border-purple-500/20' : 'text-gray-400 hover:bg-gray-900'}`}
      >
        <Plus className="w-5 h-5" />
        <span className="font-medium hidden md:block">Create Video</span>
      </button>
      <button 
        onClick={() => setActiveTab('history')}
        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'history' ? 'bg-purple-600/10 text-purple-400 border border-purple-500/20' : 'text-gray-400 hover:bg-gray-900'}`}
      >
        <History className="w-5 h-5" />
        <span className="font-medium hidden md:block">Generation Lab</span>
      </button>
    </nav>

    <div className="mt-auto space-y-2">
      <button 
        onClick={() => GeminiService.openKeySelector()}
        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-gray-400 hover:bg-gray-900 transition-all"
      >
        <Key className="w-5 h-5" />
        <span className="font-medium hidden md:block">API Key</span>
      </button>
    </div>
  </aside>
);

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('create');
  const [jobs, setJobs] = useState<VideoJob[]>([]);
  const [currentPrompt, setCurrentPrompt] = useState('');
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState('Standby');
  const [config, setConfig] = useState<VideoJob['config']>({
    aspectRatio: '16:9',
    resolution: '1080p'
  });
  const [showKeyWall, setShowKeyWall] = useState(false);

  useEffect(() => {
    const checkKey = async () => {
      const has = await GeminiService.hasKey();
      if (!has) setShowKeyWall(true);
    };
    checkKey();
    
    // Load local history
    const saved = localStorage.getItem('veoflow_jobs');
    if (saved) setJobs(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem('veoflow_jobs', JSON.stringify(jobs));
  }, [jobs]);

  const handleEnhance = async () => {
    if (!currentPrompt) return;
    setIsEnhancing(true);
    try {
      const enhanced = await GeminiService.enhancePrompt(currentPrompt);
      setCurrentPrompt(enhanced);
    } catch (err) {
      console.error(err);
    } finally {
      setIsEnhancing(false);
    }
  };

  const startGeneration = async () => {
    if (!currentPrompt) return;
    setIsGenerating(true);
    setGenerationProgress("Starting engine...");
    
    const newJob: VideoJob = {
      id: Math.random().toString(36).substr(2, 9),
      prompt: currentPrompt,
      status: 'processing',
      progress: 0,
      createdAt: Date.now(),
      config
    };

    setJobs(prev => [newJob, ...prev]);

    try {
      const videoUri = await GeminiService.generateVideo(currentPrompt, config, (status) => {
        setGenerationProgress(status);
        setJobs(prev => prev.map(j => j.id === newJob.id ? { ...j, progress: Math.min(j.progress + 10, 95) } : j));
      });

      setJobs(prev => prev.map(j => j.id === newJob.id ? { 
        ...j, 
        status: 'completed', 
        videoUri, 
        progress: 100 
      } : j));
      
      setActiveTab('history');
    } catch (error: any) {
      setJobs(prev => prev.map(j => j.id === newJob.id ? { 
        ...j, 
        status: 'failed', 
        error: error.message 
      } : j));
    } finally {
      setIsGenerating(false);
      setCurrentPrompt('');
      setGenerationProgress('Standby');
    }
  };

  const deleteJob = (id: string) => {
    setJobs(prev => prev.filter(j => j.id !== id));
  };

  if (showKeyWall) {
    return (
      <div className="fixed inset-0 bg-gray-950 flex items-center justify-center p-6 z-50">
        <div className="max-w-md w-full glass-card p-8 rounded-2xl text-center space-y-6">
          <div className="w-16 h-16 bg-purple-600/20 rounded-full flex items-center justify-center mx-auto text-purple-500">
            <Key className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold">API Key Required</h1>
          <p className="text-gray-400">
            To use the Gemini Veo 3.1 video generation model, you must select your own paid Google AI Studio API key.
          </p>
          <div className="p-4 bg-gray-900/50 rounded-lg text-sm text-left">
            <p className="text-purple-400 font-medium mb-1">Important:</p>
            <p className="text-gray-500">Ensure your project has billing enabled in the Google Cloud Console.</p>
            <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" className="text-purple-400 hover:underline mt-2 inline-block">Learn about billing &rarr;</a>
          </div>
          <button 
            onClick={async () => {
              await GeminiService.openKeySelector();
              setShowKeyWall(false);
            }}
            className="w-full py-4 bg-purple-600 hover:bg-purple-700 rounded-xl font-bold transition-all shadow-lg shadow-purple-900/20"
          >
            Select API Key
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-950 text-gray-100">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <main className="flex-1 overflow-y-auto p-4 md:p-8">
        <header className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
          <div>
            <h1 className="text-3xl font-bold gradient-text">
              {activeTab === 'create' ? 'Create Cinematic Video' : 'Generation Lab'}
            </h1>
            <p className="text-gray-500 mt-1">
              Powered by Gemini Veo 3.1 Fast Engine
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${isGenerating ? 'bg-green-500 animate-pulse' : 'bg-gray-600'}`} />
            <span className="text-sm font-medium text-gray-400">
              {isGenerating ? 'Engine Active' : 'Engine Standby'}
            </span>
          </div>
        </header>

        <div className="max-w-6xl mx-auto">
          {activeTab === 'create' ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Controls Column */}
              <div className="lg:col-span-2 space-y-6">
                <div className="glass-card p-6 rounded-2xl relative">
                  <label className="block text-sm font-medium text-gray-400 mb-2">Video Prompt</label>
                  <textarea 
                    value={currentPrompt}
                    onChange={(e) => setCurrentPrompt(e.target.value)}
                    placeholder="Describe your scene: e.g., 'A cyberpunk street in Tokyo during rain, neon reflections on puddles, slow cinematic dolly in...'"
                    className="w-full h-48 bg-gray-900/50 border border-gray-800 rounded-xl p-4 text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-600 transition-all resize-none"
                  />
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button 
                      onClick={handleEnhance}
                      disabled={isEnhancing || !currentPrompt}
                      className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg text-sm font-medium transition-all"
                    >
                      {isEnhancing ? <Loader2 className="w-4 h-4 animate-spin text-purple-400" /> : <Sparkles className="w-4 h-4 text-purple-400" />}
                      Enhance with AI
                    </button>
                    <div className="ml-auto flex items-center gap-2">
                      <span className="text-xs text-gray-600">{currentPrompt.length} characters</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="glass-card p-6 rounded-2xl">
                    <h3 className="text-sm font-medium text-gray-400 mb-4 flex items-center gap-2">
                      <Settings className="w-4 h-4" /> Aspect Ratio
                    </h3>
                    <div className="flex gap-4">
                      {['16:9', '9:16'].map((ratio) => (
                        <button
                          key={ratio}
                          onClick={() => setConfig(c => ({ ...c, aspectRatio: ratio as any }))}
                          className={`flex-1 py-3 px-4 rounded-xl border text-sm font-bold transition-all ${config.aspectRatio === ratio ? 'bg-purple-600/20 border-purple-500 text-purple-300' : 'border-gray-800 text-gray-500 hover:border-gray-700'}`}
                        >
                          {ratio} {ratio === '16:9' ? '(Landscape)' : '(Portrait)'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="glass-card p-6 rounded-2xl">
                    <h3 className="text-sm font-medium text-gray-400 mb-4 flex items-center gap-2">
                       Resolution
                    </h3>
                    <div className="flex gap-4">
                      {['720p', '1080p'].map((res) => (
                        <button
                          key={res}
                          onClick={() => setConfig(c => ({ ...c, resolution: res as any }))}
                          className={`flex-1 py-3 px-4 rounded-xl border text-sm font-bold transition-all ${config.resolution === res ? 'bg-purple-600/20 border-purple-500 text-purple-300' : 'border-gray-800 text-gray-500 hover:border-gray-700'}`}
                        >
                          {res}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Status/Preview Column */}
              <div className="space-y-6">
                <div className="glass-card p-6 rounded-2xl h-full flex flex-col items-center justify-center text-center space-y-6 min-h-[400px]">
                  {isGenerating ? (
                    <>
                      <div className="relative">
                        <div className="w-24 h-24 border-4 border-purple-600 border-t-transparent rounded-full animate-spin" />
                        <div className="absolute inset-0 flex items-center justify-center text-purple-400">
                          <Play className="w-8 h-8 ml-1" />
                        </div>
                      </div>
                      <div>
                        <h2 className="text-xl font-bold mb-2">Generating Vision</h2>
                        <p className="text-gray-400 text-sm">{generationProgress}</p>
                      </div>
                      <div className="w-full bg-gray-900 h-2 rounded-full overflow-hidden">
                        <div className="bg-purple-600 h-full transition-all duration-500" style={{ width: '60%' }} />
                      </div>
                      <p className="text-xs text-gray-600 italic">High-quality video generation can take 2-3 minutes. Please stay on this page.</p>
                    </>
                  ) : (
                    <>
                      <div className="w-20 h-20 bg-gray-900 rounded-3xl flex items-center justify-center text-gray-700 mb-4 animate-float">
                        <Play className="w-10 h-10 ml-1" />
                      </div>
                      <div className="space-y-2">
                        <h2 className="text-xl font-bold">Ready to Start</h2>
                        <p className="text-gray-400 text-sm max-w-[240px]">Confirm your prompt and settings to begin the cinematic render.</p>
                      </div>
                      <button 
                        onClick={startGeneration}
                        disabled={!currentPrompt}
                        className="w-full py-4 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl font-bold transition-all shadow-lg shadow-purple-900/30 flex items-center justify-center gap-2 group"
                      >
                        Start Generation
                        <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {jobs.length === 0 ? (
                <div className="glass-card p-20 rounded-2xl text-center space-y-4">
                  <div className="w-16 h-16 bg-gray-900 rounded-full flex items-center justify-center mx-auto text-gray-700">
                    <History className="w-8 h-8" />
                  </div>
                  <h2 className="text-2xl font-bold">No Generations Yet</h2>
                  <p className="text-gray-500">Your generated videos will appear here for you to view and download.</p>
                  <button 
                    onClick={() => setActiveTab('create')}
                    className="px-6 py-3 bg-purple-600 hover:bg-purple-700 rounded-xl font-bold transition-all"
                  >
                    Create Your First Video
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {jobs.map((job) => (
                    <div key={job.id} className="glass-card rounded-2xl overflow-hidden group flex flex-col">
                      <div className="aspect-video bg-gray-900 relative flex items-center justify-center">
                        {job.status === 'completed' && job.videoUri ? (
                          <video 
                            src={job.videoUri} 
                            controls 
                            className="w-full h-full object-cover"
                            poster={job.thumbnail}
                          />
                        ) : job.status === 'processing' ? (
                          <div className="flex flex-col items-center gap-4 p-8 text-center">
                            <Loader2 className="w-10 h-10 text-purple-500 animate-spin" />
                            <p className="text-sm font-medium text-gray-400">Rendering...</p>
                            <div className="w-full max-w-[200px] h-1 bg-gray-800 rounded-full overflow-hidden">
                              <div className="bg-purple-600 h-full transition-all" style={{ width: `${job.progress}%` }} />
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-2 text-red-400 p-8 text-center">
                            <AlertCircle className="w-10 h-10" />
                            <p className="text-sm font-bold">Generation Failed</p>
                            <p className="text-xs text-gray-500">{job.error}</p>
                          </div>
                        )}
                      </div>
                      <div className="p-4 flex-1 flex flex-col">
                        <div className="flex justify-between items-start mb-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-purple-400 bg-purple-400/10 px-2 py-0.5 rounded">
                            {job.config.aspectRatio} | {job.config.resolution}
                          </span>
                          <span className="text-[10px] text-gray-600">
                            {new Date(job.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-sm text-gray-300 line-clamp-3 mb-4 italic">
                          "{job.prompt}"
                        </p>
                        <div className="mt-auto pt-4 flex items-center justify-between border-t border-gray-800/50">
                          {job.status === 'completed' && (
                            <a 
                              href={job.videoUri} 
                              download={`veoflow-${job.id}.mp4`}
                              className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-all"
                              title="Download Video"
                            >
                              <Download className="w-4 h-4" />
                            </a>
                          )}
                          <button 
                            onClick={() => deleteJob(job.id)}
                            className="ml-auto p-2 text-gray-600 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all"
                            title="Delete Item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default App;
