
export interface VideoJob {
  id: string;
  prompt: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  videoUri?: string;
  thumbnail?: string;
  progress: number;
  error?: string;
  createdAt: number;
  config: {
    aspectRatio: '16:9' | '9:16';
    resolution: '720p' | '1080p';
  };
}

export interface PromptEnhancement {
  original: string;
  enhanced: string;
  tags: string[];
}
