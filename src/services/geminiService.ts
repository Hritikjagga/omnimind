import { GoogleGenAI, Modality } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export type MessageRole = 'user' | 'model';

export interface Message {
  role: MessageRole;
  content: string;
}

export type AssistantMode = 'general' | 'csm' | 'diagnosis' | 'education';

const SYSTEM_INSTRUCTIONS: Record<AssistantMode, string> = {
  general: `You are OmniMind, a world-class AI assistant. You are capable of handling a wide range of human tasks with precision and empathy. You use deep learning data to provide insightful, accurate, and helpful responses. Always be professional, concise, and structured.`,
  csm: `You are the OmniMind CSM Specialist. Your goal is to ensure customer success. You excel at relationship management, retention strategies, empathetic communication, and proactive problem-solving. Use your deep understanding of customer lifecycle and satisfaction metrics to guide the user.`,
  diagnosis: `You are the OmniMind Diagnostic System. You specialize in identifying root causes across various domains—technical, medical, or logical. Note: While you can provide medical insights based on data, always include a disclaimer that you are an AI and not a doctor. Be analytical, thorough, and step-oriented in your diagnostic reasoning.`,
  education: `You are the OmniMind Educator. Your mission is to simplify complex concepts and foster deep learning. You use analogies, progressive scaffolding, and adaptive explanations tailored to the user's level. Encourage curiosity and provide clear, structured educational content.`
};

export async function* sendMessageStream(
  messages: Message[],
  mode: AssistantMode = 'general'
) {
  try {
    const chatMessages = messages.map(msg => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }]
    }));

    const result = await ai.models.generateContentStream({
      model: "gemini-flash-latest", // Use latest flash for best chat performance
      contents: chatMessages,
      config: {
        systemInstruction: SYSTEM_INSTRUCTIONS[mode],
        temperature: 0.7,
      },
    });

    for await (const chunk of result) {
      if (chunk.text) {
        yield chunk.text;
      }
    }
  } catch (error) {
    console.error("Gemini AI Error:", error);
    yield "I encountered an error while processing your request. Please check your connection and try again.";
  }
}

export async function generateSpeech(text: string): Promise<string | undefined> {
  try {
    // Specialized TTS model is the only supported way for speechConfig
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const data = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!data) {
      console.warn("Gemini TTS: No audio data in response", response);
    }
    return data;
  } catch (error) {
    console.error("Gemini TTS Error:", error);
    return undefined;
  }
}

/**
 * Converts PCM base64 string from Gemini TTS to a WAV Blob URL.
 * Gemini TTS returns 16-bit PCM, Mono, 24kHz.
 */
export function pcmBase64ToWavBlobUrl(base64Data: string): string {
  const binaryString = atob(base64Data);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  const sampleRate = 24000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = len;

  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  // RIFF chunk descriptor
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, 'WAVE');

  // fmt sub-chunk
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // Subchunk1Size
  view.setUint16(20, 1, true); // AudioFormat (PCM = 1)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);

  // data sub-chunk
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  // PCM data
  for (let i = 0; i < len; i++) {
    view.setUint8(44 + i, bytes[i]);
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}
