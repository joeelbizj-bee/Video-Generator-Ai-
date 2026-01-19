
import { GoogleGenAI, Type } from "@google/genai";

export class GeminiService {
  private static getAI() {
    return new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  }

  static async enhancePrompt(prompt: string): Promise<string> {
    const ai = this.getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Enhance the following video generation prompt to be more cinematic, descriptive, and detailed. Focus on lighting, camera movement, and textures. Return ONLY the enhanced prompt. Prompt: "${prompt}"`,
      config: {
        temperature: 0.7,
        maxOutputTokens: 200,
      }
    });
    return response.text || prompt;
  }

  static async generateVideo(
    prompt: string, 
    config: { aspectRatio: '16:9' | '9:16', resolution: '720p' | '1080p' },
    onProgress: (status: string) => void
  ) {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
    
    try {
      onProgress("Initializing generation request...");
      let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt,
        config: {
          numberOfVideos: 1,
          resolution: config.resolution,
          aspectRatio: config.aspectRatio
        }
      });

      onProgress("Video is being processed by Veo engine...");
      
      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 10000));
        onProgress("Optimizing frames and rendering...");
        operation = await ai.operations.getVideosOperation({ operation: operation });
      }

      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (!downloadLink) throw new Error("No video URI returned from operation");

      // Append API key for download
      return `${downloadLink}&key=${process.env.API_KEY}`;
    } catch (error: any) {
      console.error("Video Generation Error:", error);
      throw error;
    }
  }

  static async hasKey() {
    // @ts-ignore
    return await window.aistudio.hasSelectedApiKey();
  }

  static async openKeySelector() {
    // @ts-ignore
    await window.aistudio.openSelectKey();
  }
}
