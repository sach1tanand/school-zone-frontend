import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL;

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 120000, // 120 seconds timeout (handles cold start)
});
export interface Detection {
  id: string;
  frame: number;
  timestamp: number;
  class_name: string;
  confidence: number;
  bbox: {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  };
  verified?: boolean;
}

export interface SafetyScore {
  total: number;
  pass_fail: string;
  presence: number;
  sequence: number;
  positioning: number;
  details: {
    detected_classes: string[];
    missing_classes: string[];
    presence_details: Record<string, any>;
  };
}

export interface UploadResponse {
  video_id: string;
  filename: string;
}

export interface AnalyzeResponse {
  video_id: string;
  status: string;
}

export interface ResultsResponse {
  status: string;
  detections: Detection[];
  safety_score: SafetyScore;
}

export interface StatsResponse {
  total_videos: number;
  total_detections: number;
  total_feedbacks: number;
  avg_safety_score: number;
  pass_rate: number;
  class_counts: Record<string, number>;
}

export const uploadFile = async (file: File, location?: string): Promise<UploadResponse> => {
  const formData = new FormData();
  formData.append('file', file);
  if (location) {
    formData.append('location', location);
  }

  const response = await api.post('/api/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const analyzeVideo = async (
  videoId: string,
  sampleEvery: number = 5,
  confidenceThreshold: number = 0.25
): Promise<AnalyzeResponse> => {
  const response = await api.post(`/api/analyze/${videoId}`, {
    sample_every: sampleEvery,
    confidence_threshold: confidenceThreshold,
  });
  return response.data;
};

export const getResults = async (videoId: string): Promise<ResultsResponse> => {
  const response = await api.get(`/api/results/${videoId}`);
  return response.data;
};

export const getScore = async (videoId: string): Promise<SafetyScore> => {
  const response = await api.get(`/api/score/${videoId}`);
  return response.data;
};

export const submitFeedback = async (feedback: {
  detection_id?: string;
  video_id: string;
  frame_number: number;
  original_class?: string;
  corrected_class?: string;
  is_false_positive?: boolean;
  is_missed?: boolean;
  bbox?: { x1: number; y1: number; x2: number; y2: number };
}): Promise<{ message: string }> => {
  const response = await api.post('/api/feedback', feedback);
  return response.data;
};

export const getStats = async (): Promise<StatsResponse> => {
  const response = await api.get('/api/stats');
  return response.data;
};

export const triggerRetraining = async (): Promise<{ message: string }> => {
  const response = await api.post('/api/retrain');
  return response.data;
};

export const downloadReport = async (videoId: string): Promise<Blob> => {
  const response = await api.get(`/api/report/${videoId}`, {
    responseType: 'blob',
  });
  return response.data;
};

export default api;
