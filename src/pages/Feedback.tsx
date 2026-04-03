import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Square, MousePointer, Trash2, CheckCircle, PlusCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import LoadingSpinner from '../components/LoadingSpinner';
import { getResults, submitFeedback, type Detection } from '../services/api';
import { CLASS_COLORS, formatClassName, ALL_CLASSES } from '../utils/constants';
import type { ToastType } from '../components/Toast';

interface FeedbackProps {
  addToast: (message: string, type: ToastType) => void;
}

type Tool = 'select' | 'draw' | 'delete';

interface BoundingBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

const Feedback = ({ addToast }: FeedbackProps) => {
  const { videoId } = useParams<{ videoId: string }>();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [loading, setLoading] = useState(true);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [maxFrame, setMaxFrame] = useState(0);
  const [tool, setTool] = useState<Tool>('select');
  const [selectedDetection, setSelectedDetection] = useState<Detection | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(null);
  const [currentBox, setCurrentBox] = useState<BoundingBox | null>(null);
  const [newBoxClass, setNewBoxClass] = useState(ALL_CLASSES[0]);
  const [feedbackCount, setFeedbackCount] = useState(0);

  useEffect(() => {
    if (!videoId) return;

    const fetchResults = async () => {
      try {
        const results = await getResults(videoId);
        setDetections(results.detections);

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
  }, [currentFrame, detections, selectedDetection, currentBox]);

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
      const { bbox, class_name } = detection;
      const color = CLASS_COLORS[class_name] || '#FFFFFF';
      const isSelected = selectedDetection?.id === detection.id;

      ctx.strokeStyle = color;
      ctx.lineWidth = isSelected ? 4 : 2;
      ctx.strokeRect(bbox.x1, bbox.y1, bbox.x2 - bbox.x1, bbox.y2 - bbox.y1);

      ctx.fillStyle = color;
      ctx.globalAlpha = 0.2;
      ctx.fillRect(bbox.x1, bbox.y1, bbox.x2 - bbox.x1, bbox.y2 - bbox.y1);
      ctx.globalAlpha = 1;

      ctx.fillStyle = color;
      const label = formatClassName(class_name);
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

    if (currentBox) {
      const color = CLASS_COLORS[newBoxClass] || '#FFFFFF';
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(
        currentBox.x1,
        currentBox.y1,
        currentBox.x2 - currentBox.x1,
        currentBox.y2 - currentBox.y1
      );
      ctx.setLineDash([]);
    }
  };

  const getCanvasCoordinates = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const coords = getCanvasCoordinates(e);

    if (tool === 'select') {
      const frameDetections = detections.filter((d) => d.frame === currentFrame);
      const clicked = frameDetections.find((d) => {
        const { bbox } = d;
        return (
          coords.x >= bbox.x1 &&
          coords.x <= bbox.x2 &&
          coords.y >= bbox.y1 &&
          coords.y <= bbox.y2
        );
      });
      setSelectedDetection(clicked || null);
    } else if (tool === 'draw') {
      setIsDrawing(true);
      setDrawStart(coords);
      setCurrentBox(null);
    } else if (tool === 'delete') {
      const frameDetections = detections.filter((d) => d.frame === currentFrame);
      const clicked = frameDetections.find((d) => {
        const { bbox } = d;
        return (
          coords.x >= bbox.x1 &&
          coords.x <= bbox.x2 &&
          coords.y >= bbox.y1 &&
          coords.y <= bbox.y2
        );
      });

      if (clicked) {
        handleDeleteDetection(clicked);
      }
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !drawStart || tool !== 'draw') return;

    const coords = getCanvasCoordinates(e);
    setCurrentBox({
      x1: Math.min(drawStart.x, coords.x),
      y1: Math.min(drawStart.y, coords.y),
      x2: Math.max(drawStart.x, coords.x),
      y2: Math.max(drawStart.y, coords.y),
    });
  };

  const handleCanvasMouseUp = () => {
    if (isDrawing && currentBox && tool === 'draw') {
      setIsDrawing(false);
      setDrawStart(null);
    }
  };

  const handleAddMissedDetection = async () => {
    if (!currentBox || !videoId) return;

    try {
      await submitFeedback({
        video_id: videoId,
        frame_number: currentFrame,
        is_missed: true,
        corrected_class: newBoxClass,
        bbox: currentBox,
      });

      addToast('Missed detection added', 'success');
      setFeedbackCount(feedbackCount + 1);
      setCurrentBox(null);
      setTool('select');
    } catch (error: any) {
      addToast(error.response?.data?.message || 'Failed to add detection', 'error');
    }
  };

  const handleMarkCorrect = async () => {
    if (!selectedDetection || !videoId) return;

    try {
      await submitFeedback({
        detection_id: selectedDetection.id,
        video_id: videoId,
        frame_number: selectedDetection.frame,
        original_class: selectedDetection.class_name,
        corrected_class: selectedDetection.class_name,
      });

      addToast('Marked as correct', 'success');
      setFeedbackCount(feedbackCount + 1);
      setSelectedDetection(null);
    } catch (error: any) {
      addToast(error.response?.data?.message || 'Failed to submit feedback', 'error');
    }
  };

  const handleChangeClass = async (newClass: string) => {
    if (!selectedDetection || !videoId) return;

    try {
      await submitFeedback({
        detection_id: selectedDetection.id,
        video_id: videoId,
        frame_number: selectedDetection.frame,
        original_class: selectedDetection.class_name,
        corrected_class: newClass,
      });

      addToast('Class corrected', 'success');
      setFeedbackCount(feedbackCount + 1);
      setSelectedDetection(null);
    } catch (error: any) {
      addToast(error.response?.data?.message || 'Failed to submit correction', 'error');
    }
  };

  const handleDeleteDetection = async (detection: Detection) => {
    if (!videoId) return;

    try {
      await submitFeedback({
        detection_id: detection.id,
        video_id: videoId,
        frame_number: detection.frame,
        is_false_positive: true,
      });

      addToast('Marked as false positive', 'success');
      setFeedbackCount(feedbackCount + 1);
      setDetections(detections.filter((d) => d.id !== detection.id));
      setSelectedDetection(null);
    } catch (error: any) {
      addToast(error.response?.data?.message || 'Failed to delete detection', 'error');
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <LoadingSpinner message="Loading feedback interface..." size="lg" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <Link
          to={`/analysis/${videoId}`}
          className="flex items-center text-[#1e3a5f] hover:text-[#2d5080] transition-colors"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Analysis
        </Link>
        <div className="bg-[#1e3a5f] text-white px-4 py-2 rounded-lg">
          Feedbacks Submitted: {feedbackCount}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-bold text-[#1e3a5f] mb-4">Feedback Annotation</h2>

            <div className="mb-4 flex space-x-2">
              <button
                onClick={() => setTool('select')}
                className={`flex items-center px-4 py-2 rounded-lg transition-colors ${
                  tool === 'select'
                    ? 'bg-[#1e3a5f] text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                <MousePointer className="w-4 h-4 mr-2" />
                Select
              </button>
              <button
                onClick={() => setTool('draw')}
                className={`flex items-center px-4 py-2 rounded-lg transition-colors ${
                  tool === 'draw'
                    ? 'bg-[#1e3a5f] text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                <Square className="w-4 h-4 mr-2" />
                Draw Box
              </button>
              <button
                onClick={() => setTool('delete')}
                className={`flex items-center px-4 py-2 rounded-lg transition-colors ${
                  tool === 'delete'
                    ? 'bg-red-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </button>
            </div>

            <div ref={containerRef} className="relative">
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
                className="absolute top-0 left-0 w-full h-full cursor-crosshair"
                onMouseDown={handleCanvasMouseDown}
                onMouseMove={handleCanvasMouseMove}
                onMouseUp={handleCanvasMouseUp}
                onMouseLeave={handleCanvasMouseUp}
              />
            </div>

            {maxFrame > 0 && (
              <div className="mt-6">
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
            )}

            {currentBox && tool === 'draw' && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg"
              >
                <h4 className="font-semibold text-gray-900 mb-3">Add New Detection</h4>
                <div className="flex items-center space-x-3">
                  <select
                    value={newBoxClass}
                    onChange={(e) => setNewBoxClass(e.target.value)}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none"
                  >
                    {ALL_CLASSES.map((className) => (
                      <option key={className} value={className}>
                        {formatClassName(className)}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={handleAddMissedDetection}
                    className="flex items-center px-4 py-2 bg-[#f97316] text-white rounded-lg hover:bg-[#ea580c] transition-colors"
                  >
                    <PlusCircle className="w-4 h-4 mr-2" />
                    Add Detection
                  </button>
                  <button
                    onClick={() => {
                      setCurrentBox(null);
                      setTool('select');
                    }}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Detection Tools</h3>

            {selectedDetection ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-4"
              >
                <div className="p-4 bg-gray-50 rounded-lg">
                  <div className="text-sm text-gray-600 mb-1">Selected Detection</div>
                  <div className="font-semibold text-gray-900">
                    {formatClassName(selectedDetection.class_name)}
                  </div>
                  <div className="text-sm text-gray-500 mt-1">
                    Confidence: {(selectedDetection.confidence * 100).toFixed(1)}%
                  </div>
                </div>

                <button
                  onClick={handleMarkCorrect}
                  className="w-full flex items-center justify-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Mark as Correct
                </button>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Change Class
                  </label>
                  <select
                    onChange={(e) => handleChangeClass(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent outline-none"
                    defaultValue=""
                  >
                    <option value="" disabled>
                      Select new class
                    </option>
                    {ALL_CLASSES.filter((c) => c !== selectedDetection.class_name).map((className) => (
                      <option key={className} value={className}>
                        {formatClassName(className)}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={() => handleDeleteDetection(selectedDetection)}
                  className="w-full flex items-center justify-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Mark as False Positive
                </button>

                <button
                  onClick={() => setSelectedDetection(null)}
                  className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Deselect
                </button>
              </motion.div>
            ) : (
              <div className="text-center text-gray-500 py-8">
                {tool === 'select' && 'Click on a detection to select it'}
                {tool === 'draw' && 'Draw a box around a missed detection'}
                {tool === 'delete' && 'Click on a detection to delete it'}
              </div>
            )}

            <div className="mt-6 pt-6 border-t border-gray-200">
              <h4 className="font-semibold text-gray-900 mb-2">Keyboard Shortcuts</h4>
              <div className="space-y-1 text-sm text-gray-600">
                <div className="flex justify-between">
                  <span>Previous Frame</span>
                  <kbd className="px-2 py-1 bg-gray-100 rounded">←</kbd>
                </div>
                <div className="flex justify-between">
                  <span>Next Frame</span>
                  <kbd className="px-2 py-1 bg-gray-100 rounded">→</kbd>
                </div>
                <div className="flex justify-between">
                  <span>Delete Box</span>
                  <kbd className="px-2 py-1 bg-gray-100 rounded">D</kbd>
                </div>
                <div className="flex justify-between">
                  <span>Correct Box</span>
                  <kbd className="px-2 py-1 bg-gray-100 rounded">C</kbd>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Feedback;
