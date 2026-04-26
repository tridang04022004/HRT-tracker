import { useState, useRef, useCallback } from 'react';

export interface PitchResult {
  medianHz: number;
  minHz: number;
  maxHz: number;
  durationS: number;
  allHz: number[];  // detected values per frame (non-null)
}

async function analyzeBuffer(audioCtx: AudioContext, arrayBuffer: ArrayBuffer): Promise<PitchResult> {
  const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
  const channelData = audioBuffer.getChannelData(0);
  const sampleRate = audioBuffer.sampleRate;
  const durationS = audioBuffer.duration;

  // Import pitchfinder dynamically to keep bundle tree-shakeable
  const { YIN } = await import('pitchfinder');
  const detectPitch = YIN({ sampleRate });

  // Slice into 2048-sample frames, step 1024
  const frameSize = 2048;
  const hop = 1024;
  const pitches: number[] = [];

  for (let i = 0; i + frameSize < channelData.length; i += hop) {
    const frame = channelData.slice(i, i + frameSize);
    const pitch = detectPitch(frame);
    if (pitch !== null && pitch > 50 && pitch < 1000) {
      pitches.push(pitch);
    }
  }

  if (pitches.length === 0) {
    throw new Error('No pitch detected. Try speaking during the recording.');
  }

  pitches.sort((a, b) => a - b);
  const medianHz = pitches[Math.floor(pitches.length / 2)];
  const minHz = pitches[0];
  const maxHz = pitches[pitches.length - 1];

  return { medianHz, minHz, maxHz, durationS, allHz: pitches };
}

export function usePitchAnalysis() {
  const [recording, setRecording] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = useCallback(async (): Promise<void> => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mediaRecorderRef.current = mr;
      mr.start(100);
      setRecording(true);
    } catch (err: any) {
      setError(err.message ?? 'Microphone access denied');
    }
  }, []);

  const stopRecording = useCallback((): Promise<PitchResult> => {
    return new Promise((resolve, reject) => {
      const mr = mediaRecorderRef.current;
      if (!mr) { reject(new Error('Not recording')); return; }

      mr.onstop = async () => {
        setRecording(false);
        setProcessing(true);
        try {
          const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
          const arrayBuffer = await blob.arrayBuffer();
          const audioCtx = new AudioContext();
          const result = await analyzeBuffer(audioCtx, arrayBuffer);
          audioCtx.close();
          resolve(result);
        } catch (err: any) {
          setError(err.message ?? 'Analysis failed');
          reject(err);
        } finally {
          setProcessing(false);
          mr.stream.getTracks().forEach((t) => t.stop());
        }
      };
      mr.stop();
    });
  }, []);

  const analyzeFile = useCallback(async (file: File): Promise<PitchResult> => {
    setError(null);
    setProcessing(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const audioCtx = new AudioContext();
      const result = await analyzeBuffer(audioCtx, arrayBuffer);
      audioCtx.close();
      return result;
    } catch (err: any) {
      setError(err.message ?? 'Analysis failed');
      throw err;
    } finally {
      setProcessing(false);
    }
  }, []);

  return { recording, processing, error, startRecording, stopRecording, analyzeFile };
}
