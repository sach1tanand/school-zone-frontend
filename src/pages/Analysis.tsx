import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ThumbsUp, ThumbsDown, Trash2, ChevronLeft, ChevronRight, Download, Share2, BarChart3 } from 'lucide-react';
import { motion } from 'framer-motion';
import LoadingSpinner from '../components/LoadingSpinner';
import { getResults, submitFeedback, type Detection } from '../services/api';
import { CLASS_COLORS, formatClassName, getScoreColor } from '../utils/constants';
import type { ToastType } from '../components/Toast';

interface AnalysisProps {
  addToast: (message: string, type: ToastType) => void;
}

const Analysis = ({ addToast }: AnalysisProps) => {
  const { videoId } = useParams<{ videoId: string }>();
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  const [loading, setLoading] = useState(true);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [maxFrame, setMaxFrame] = useState(0);
  const [highlightedDetection, setHighlightedDetection] = useState<string | null>(null);
  const [safetyScore, setSafetyScore] = useState<any>(null);
  const [showCorrectionModal, setShowCorrectionModal] = useState(false);
  const [selectedDetection, setSelectedDetection] = useState<Detection | null>(null);
  const [correctedClass, setCorrectedClass] = useState('');

  useEffect(() => {
    if (!videoId) return;

    const fetchResults = async () => {
      try {
        const results = await getResults(videoId);
        setDetections(results.detections);
        setSafetyScore(results.safety_score);

        const frames = results.detections.map((d) => d.frame);
        const max = Math.max(...frames, 0);
        setMaxFrame(max);
        setCurrentFrame(0);
        setLoading(false);
      } catch (error: any) {
        addToast(error.response?.data?.message || 'Failed to load results', 'error');
        setLoading(false);
      }
    };

    fetchResults();
  }, [videoId, addToast]);

  useEffect(() => {
    drawCanvas();
  }, [currentFrame, detections, highlightedDetection]);

  const drawCanvas = () => {
    const canvas = canvasRef.current;
    const image = imageRef.current;

    if (!canvas || !image) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = image.naturalWidth || 640;
    canvas.height = image.naturalHeight || 480;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const frameDetections = detections.filter((d) => d.frame === currentFrame);

    frameDetections.forEach((detection) => {
      const { bbox, class_name, confidence } = detection;
      const color = CLASS_COLORS[class_name] || '#FFFFFF';
      const isHighlighted = highlightedDetection === detection.id;

      ctx.strokeStyle = color;
      ctx.lineWidth = isHighlighted ? 4 : 2;
      ctx.strokeRect(bbox.x1, bbox.y1, bbox.x2 - bbox.x1, bbox.y2 - bbox.y1);

      ctx.fillStyle = color;
      ctx.globalAlpha = 0.3;
      ctx.fillRect(bbox.x1, bbox.y1, bbox.x2 - bbox.x1, bbox.y2 - bbox.y1);
      ctx.globalAlpha = 1;

      ctx.fillStyle = color;
      const label = `${formatClassName(class_name)} ${(confidence * 100).toFixed(1)}%`;
      const padding = 4;
      const textMetrics = ctx.measureText(label);
      const textHeight = 16;

      ctx.fillRect(
        bbox.x1,
        bbox.y1 - textHeight - padding * 2,
        textMetrics.width + padding * 2,
        textHeight + padding * 2
      );

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '14px sans-serif';
      ctx.fillText(label, bbox.x1 + padding, bbox.y1 - padding);
    });
  };

  const handleFeedback = async (detection: Detection, type: 'correct' | 'incorrect' | 'delete') => {
    try {
      if (type === 'correct') {
        await submitFeedback({
          detection_id: detection.id,
          video_id: videoId!,
          frame_number: detection.frame,
          original_class: detection.class_name,
          corrected_class: detection.class_name,
        });
        addToast('Marked as correct', 'success');
      } else if (type === 'delete') {
        await submitFeedback({
          detection_id: detection.id,
          video_id: videoId!,
          frame_number: detection.frame,
          is_false_positive: true,
        });
        addToast('Marked as false positive', 'success');
        setDetections(detections.filter((d) => d.id !== detection.id));
      } else if (type === 'incorrect') {
        setSelectedDetection(detection);
        setCorrectedClass(detection.class_name);
        setShowCorrectionModal(true);
      }
    } catch (error: any) {
      addToast(error.response?.data?.message || 'Failed to submit feedback', 'error');
    }
  };

  const submitCorrection = async () => {
    if (!selectedDetection || !correctedClass) return;

    try {
      await submitFeedback({
        detection_id: selectedDetection.id,
        video_id: videoId!,
        frame_number: selectedDetection.frame,
        original_class: selectedDetection.class_name,
        corrected_class: correctedClass,
      });
      addToast('Correction submitted', 'success');
      setShowCorrectionModal(false);
      setSelectedDetection(null);
    } catch (error: any) {
      addToast(error.response?.data?.message || 'Failed to submit correction', 'error');
    }
  };

  const exportCSV = () => {
    const csv = [
      ['Frame', 'Class', 'Confidence', 'X1', 'Y1', 'X2', 'Y2'],
      ...detections.map((d) => [
        d.frame,
        d.class_name,
        d.confidence,
        d.bbox.x1,
        d.bbox.y1,
        d.bbox.x2,
        d.bbox.y2,
      ]),
    ]
      .map((row) => row.join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `detections_${videoId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <LoadingSpinner message="Loading analysis..." size="lg" />
      </div>
    );
  }

  const groupedDetections = detections.reduce((acc, detection) => {
    if (!acc[detection.class_name]) {
      acc[detection.class_name] = [];
    }
    acc[detection.class_name].push(detection);
    return acc;
  }, {} as Record<string, Detection[]>);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-[#1e3a5f]">Analysis Results</h1>
        <div className="flex space-x-3">
          <button
            onClick={exportCSV}
            className="flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </button>
          <button
            onClick={() => addToast('Share link copied!', 'success')}
            className="flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Share2 className="w-4 h-4 mr-2" />
            Share
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="relative">
              <img
                ref={imageRef}
                src={`${import.meta.env.VITE_API_URL}/api/frame/${videoId}/${currentFrame}`}
                alt="Frame"
                className="w-full rounded-lg"
                crossOrigin="anonymous"
                onLoad={drawCanvas}
                onError={(e) => {
                  e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="640" height="480"%3E%3Crect width="640" height="480" fill="%23ccc"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" fill="%23666"%3EFrame not available%3C/text%3E%3C/svg%3E';
                }}
              />
              <canvas
                ref={canvasRef}
                className="absolute top-0 left-0 w-full h-full"
              />
            </div>

            {maxFrame > 0 && (
              <div className="mt-6">
                <div className="flex items-center space-x-4">
                  <button
                    onClick={() => setCurrentFrame(Math.max(0, currentFrame - 1))}
                    disabled={currentFrame === 0}
                    className="p-2 bg-[#1e3a5f] text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[#2d5080] transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <div className="flex-1">
                    <input
                      type="range"
                      min="0"
                      max={maxFrame}
                      value={currentFrame}
                      onChange={(e) => setCurrentFrame(parseInt(e.target.value, 10))}
                      className="w-full"
                    />
                    <div className="flex justify-between text-sm text-gray-600 mt-1">
                      <span>Frame: {currentFrame}</span>
                      <span>Total: {maxFrame}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setCurrentFrame(Math.min(maxFrame, currentFrame + 1))}
                    disabled={currentFrame === maxFrame}
                    className="p-2 bg-[#1e3a5f] text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[#2d5080] transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {safetyScore && (
            <div className="bg-white rounded-lg shadow-lg p-6 mt-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Safety Score</h3>
                  <div className="flex items-center space-x-4">
                    <div className="text-4xl font-bold" style={{ color: getScoreColor(safetyScore.total) }}>
                      {safetyScore.total.toFixed(1)}
                    </div>
                    <div
                      className="px-4 py-2 rounded-lg font-bold text-white"
                      style={{ backgroundColor: getScoreColor(safetyScore.total) }}
                    >
                      {safetyScore.pass_fail}
                    </div>
                  </div>
                </div>
                <Link
                  to={`/score/${videoId}`}
                  className="flex items-center px-6 py-3 bg-[#f97316] text-white rounded-lg hover:bg-[#ea580c] transition-colors"
                >
                  <BarChart3 className="w-5 h-5 mr-2" />
                  View Full Report
                </Link>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Detections</h3>
              <Link
                to={`/feedback/${videoId}`}
                className="text-sm text-[#f97316] hover:text-[#ea580c] font-medium"
              >
                Add Feedback
              </Link>
            </div>

            <div className="space-y-4 max-h-[600px] overflow-y-auto">
              {Object.entries(groupedDetections).map(([className, dets]) => (
                <div key={className} className="border-l-4 pl-4" style={{ borderColor: CLASS_COLORS[className] }}>
                  <h4 className="font-semibold text-gray-900 mb-2">
                    {formatClassName(className)} ({dets.length})
                  </h4>
                  <div className="space-y-2">
                    {dets.map((detection) => (
                      <motion.div
                        key={detection.id}
                        whileHover={{ scale: 1.02 }}
                        className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                          highlightedDetection === detection.id
                            ? 'border-[#f97316] bg-orange-50'
                            : 'border-gray-200 hover:bg-gray-50'
                        }`}
                        onClick={() => {
                          setHighlightedDetection(detection.id);
                          setCurrentFrame(detection.frame);
                        }}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex-1">
                            <div className="text-sm text-gray-600">Frame {detection.frame}</div>
                            <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                              <div
                                className="h-2 rounded-full"
                                style={{
                                  width: `${detection.confidence * 100}%`,
                                  backgroundColor: CLASS_COLORS[className],
                                }}
                              />
                            </div>
                            <div className="text-xs text-gray-500 mt-1">
                              {(detection.confidence * 100).toFixed(1)}% confidence
                            </div>
                          </div>
                        </div>
                        <div className="flex space-x-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleFeedback(detection, 'correct');
                            }}
                            className="flex-1 flex items-center justify-center px-2 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors"
                          >
                            <ThumbsUp className="w-3 h-3 mr-1" />
                            <span className="text-xs">Correct</span>
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleFeedback(detection, 'incorrect');
                            }}
                            className="flex-1 flex items-center justify-center px-2 py-1 bg-yellow-100 text-yellow-700 rounded hover:bg-yellow-200 transition-colors"
                          >
                            <ThumbsDown className="w-3 h-3 mr-1" />
                            <span className="text-xs">Fix</span>
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleFeedback(detection, 'delete');
                            }}
                            className="flex-1 flex items-center justify-center px-2 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors"
                          >
                            <Trash2 className="w-3 h-3 mr-1" />
                            <span className="text-xs">Delete</span>
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {showCorrectionModal && selectedDetection && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-lg p-6 max-w-md w-full mx-4"
          >
            <h3 className="text-xl font-bold text-gray-900 mb-4">Correct Detection</h3>
            <p className="text-gray-600 mb-4">
              Original: <span className="font-semibold">{formatClassName(selectedDetection.class_name)}</span>
            </p>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Correct Class
            </label>
            <select
              value={correctedClass}
              onChange={(e) => setCorrectedClass(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none mb-4"
            >
              {Object.keys(CLASS_COLORS).map((className) => (
                <option key={className} value={className}>
                  {formatClassName(className)}
                </option>
              ))}
            </select>
            <div className="flex space-x-3">
              <button
                onClick={() => {
                  setShowCorrectionModal(false);
                  setSelectedDetection(null);
                }}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={submitCorrection}
                className="flex-1 px-4 py-2 bg-[#f97316] text-white rounded-lg hover:bg-[#ea580c] transition-colors"
              >
                Submit
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default Analysis;
