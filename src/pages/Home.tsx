import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { Upload, MapPin, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import LoadingSpinner from '../components/LoadingSpinner';
import { uploadFile, analyzeVideo, getResults } from '../services/api';
import {
  saveRecentAnalysis,
  getRecentAnalyses,
  saveConfidenceThreshold,
  saveSampleRate,
  getConfidenceThreshold,
  getSampleRate,
} from '../utils/storage';
import type { ToastType } from '../components/Toast';

interface HomeProps {
  addToast: (message: string, type: ToastType) => void;
}

const Home = ({ addToast }: HomeProps) => {
  const navigate = useNavigate();
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [location, setLocation] = useState('');
  const [confidenceThreshold, setConfidenceThreshold] = useState(getConfidenceThreshold());
  const [sampleRate, setSampleRate] = useState(getSampleRate());
  const [statusMessage, setStatusMessage] = useState('');
  const [recentAnalyses, setRecentAnalyses] = useState(getRecentAnalyses());

  useEffect(() => {
    saveConfidenceThreshold(confidenceThreshold);
  }, [confidenceThreshold]);

  useEffect(() => {
    saveSampleRate(sampleRate);
  }, [sampleRate]);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (acceptedFiles.length === 0) return;

      const file = acceptedFiles[0];
      setUploading(true);
      setStatusMessage('Uploading file...');

      try {
        const uploadResponse = await uploadFile(file, location || undefined);
        addToast('File uploaded successfully!', 'success');

        setUploading(false);
        setProcessing(true);
        setStatusMessage('Starting analysis...');

        await analyzeVideo(uploadResponse.video_id, sampleRate, confidenceThreshold);

        setStatusMessage('Processing video...');

        const pollInterval = setInterval(async () => {
          try {
            const results = await getResults(uploadResponse.video_id);

            if (results.status === 'completed') {
              clearInterval(pollInterval);
              setProcessing(false);
              saveRecentAnalysis(uploadResponse.video_id, uploadResponse.filename, location);
              addToast('Analysis completed!', 'success');
              navigate(`/analysis/${uploadResponse.video_id}`);
            } else if (results.status === 'failed') {
              clearInterval(pollInterval);
              setProcessing(false);
              addToast('Analysis failed. Please try again.', 'error');
            }
          } catch (error) {
            console.error('Polling error:', error);
          }
        }, 3000);

        setTimeout(() => {
          clearInterval(pollInterval);
          if (processing) {
            setProcessing(false);
            addToast('Analysis timed out. Please check admin panel.', 'error');
          }
        }, 300000);

      } catch (error: any) {
        setUploading(false);
        setProcessing(false);
        addToast(error.response?.data?.message || 'Upload failed', 'error');
      }
    },
    [location, confidenceThreshold, sampleRate, addToast, navigate, processing]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'video/*': ['.mp4', '.avi', '.mov'],
      'image/*': ['.jpg', '.jpeg', '.png'],
    },
    multiple: false,
    disabled: uploading || processing,
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-12"
      >
        <h1 className="text-5xl font-bold text-[#1e3a5f] mb-4">
          School Zone Safety Auditor
        </h1>
        <p className="text-xl text-gray-600">
          IRC:SP:32-2023 Compliant AI Detection System
        </p>
      </motion.div>

      {uploading || processing ? (
        <div className="bg-white rounded-lg shadow-lg p-12">
          <LoadingSpinner message={statusMessage} size="lg" />
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
            <div
              {...getRootProps()}
              className={`border-4 border-dashed rounded-lg p-16 text-center cursor-pointer transition-colors ${
                isDragActive
                  ? 'border-[#f97316] bg-orange-50'
                  : 'border-gray-300 hover:border-[#1e3a5f]'
              }`}
            >
              <input {...getInputProps()} />
              <Upload className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              {isDragActive ? (
                <p className="text-lg text-[#f97316] font-medium">
                  Drop the file here...
                </p>
              ) : (
                <>
                  <p className="text-lg text-gray-700 mb-2">
                    Drag and drop a video or image here
                  </p>
                  <p className="text-sm text-gray-500">
                    Supports MP4, AVI, MOV, JPG, PNG
                  </p>
                </>
              )}
            </div>

            <div className="mt-8 space-y-6">
              <div>
                <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                  <MapPin className="w-4 h-4 mr-2" />
                  Location (Optional)
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Enter location name"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Confidence Threshold: {confidenceThreshold.toFixed(2)}
                </label>
                <input
                  type="range"
                  min="0.1"
                  max="0.9"
                  step="0.05"
                  value={confidenceThreshold}
                  onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>0.1 (Low)</span>
                  <span>0.9 (High)</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Sample Every N Frames: {sampleRate}
                </label>
                <input
                  type="range"
                  min="1"
                  max="30"
                  step="1"
                  value={sampleRate}
                  onChange={(e) => setSampleRate(parseInt(e.target.value, 10))}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>1 (Every frame)</span>
                  <span>30 (Every 30th)</span>
                </div>
              </div>
            </div>
          </div>

          {recentAnalyses.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-white rounded-lg shadow-lg p-8"
            >
              <h2 className="text-2xl font-bold text-[#1e3a5f] mb-6">Recent Analyses</h2>
              <div className="space-y-3">
                {recentAnalyses.map((analysis) => (
                  <div
                    key={analysis.videoId}
                    onClick={() => navigate(`/analysis/${analysis.videoId}`)}
                    className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <div>
                      <p className="font-medium text-gray-900">{analysis.filename}</p>
                      {analysis.location && (
                        <p className="text-sm text-gray-500">{analysis.location}</p>
                      )}
                    </div>
                    <div className="flex items-center text-sm text-gray-500">
                      <Clock className="w-4 h-4 mr-1" />
                      {new Date(analysis.timestamp).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </motion.div>
      )}
    </div>
  );
};

export default Home;
