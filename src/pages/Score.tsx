import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Download, Share2, CheckCircle, XCircle, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import LoadingSpinner from '../components/LoadingSpinner';
import { getScore, downloadReport, type SafetyScore } from '../services/api';
import { CLASS_WEIGHTS, formatClassName, getScoreColor, getPassFailStatus, ALL_CLASSES } from '../utils/constants';
import type { ToastType } from '../components/Toast';

interface ScoreProps {
  addToast: (message: string, type: ToastType) => void;
}

const Score = ({ addToast }: ScoreProps) => {
  const { videoId } = useParams<{ videoId: string }>();
  const [loading, setLoading] = useState(true);
  const [score, setScore] = useState<SafetyScore | null>(null);

  useEffect(() => {
    if (!videoId) return;

    const fetchScore = async () => {
      try {
        const data = await getScore(videoId);
        setScore(data);
        setLoading(false);
      } catch (error: any) {
        addToast(error.response?.data?.message || 'Failed to load score', 'error');
        setLoading(false);
      }
    };

    fetchScore();
  }, [videoId, addToast]);

  const handleDownloadReport = async () => {
    if (!videoId) return;

    try {
      const blob = await downloadReport(videoId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `safety_report_${videoId}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      addToast('Report downloaded successfully', 'success');
    } catch (error: any) {
      addToast(error.response?.data?.message || 'Failed to download report', 'error');
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <LoadingSpinner message="Loading score..." size="lg" />
      </div>
    );
  }

  if (!score) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="text-center text-gray-600">No score data available</div>
      </div>
    );
  }

  const scoreColor = getScoreColor(score.total);
  const passFailStatus = getPassFailStatus(score.total);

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
        <div className="flex space-x-3">
          <button
            onClick={handleDownloadReport}
            className="flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Download className="w-4 h-4 mr-2" />
            Download PDF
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

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-lg shadow-lg p-8 mb-6"
      >
        <h1 className="text-3xl font-bold text-[#1e3a5f] mb-8 text-center">
          Safety Score Report
        </h1>

        <div className="flex flex-col items-center mb-8">
          <div className="relative w-64 h-64 mb-4">
            <svg className="transform -rotate-90" width="256" height="256">
              <circle
                cx="128"
                cy="128"
                r="100"
                fill="none"
                stroke="#e5e7eb"
                strokeWidth="20"
              />
              <circle
                cx="128"
                cy="128"
                r="100"
                fill="none"
                stroke={scoreColor}
                strokeWidth="20"
                strokeDasharray={`${(score.total / 10) * 628} 628`}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-6xl font-bold" style={{ color: scoreColor }}>
                {score.total.toFixed(1)}
              </div>
              <div className="text-gray-600 text-lg">out of 10</div>
            </div>
          </div>

          <div
            className="px-8 py-4 rounded-lg font-bold text-white text-2xl"
            style={{ backgroundColor: scoreColor }}
          >
            {passFailStatus}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-blue-50 rounded-lg p-6 border border-blue-200">
            <h3 className="text-sm font-semibold text-gray-600 mb-2">Presence Score</h3>
            <div className="text-3xl font-bold text-blue-600 mb-1">
              {score.presence.toFixed(1)}
            </div>
            <div className="text-sm text-gray-500">Weight: 50%</div>
            <div className="w-full bg-blue-200 rounded-full h-2 mt-2">
              <div
                className="bg-blue-600 h-2 rounded-full"
                style={{ width: `${(score.presence / 10) * 100}%` }}
              />
            </div>
          </div>

          <div className="bg-purple-50 rounded-lg p-6 border border-purple-200">
            <h3 className="text-sm font-semibold text-gray-600 mb-2">Sequence Score</h3>
            <div className="text-3xl font-bold text-purple-600 mb-1">
              {score.sequence.toFixed(1)}
            </div>
            <div className="text-sm text-gray-500">Weight: 30%</div>
            <div className="w-full bg-purple-200 rounded-full h-2 mt-2">
              <div
                className="bg-purple-600 h-2 rounded-full"
                style={{ width: `${(score.sequence / 10) * 100}%` }}
              />
            </div>
          </div>

          <div className="bg-green-50 rounded-lg p-6 border border-green-200">
            <h3 className="text-sm font-semibold text-gray-600 mb-2">Positioning Score</h3>
            <div className="text-3xl font-bold text-green-600 mb-1">
              {score.positioning.toFixed(1)}
            </div>
            <div className="text-sm text-gray-500">Weight: 20%</div>
            <div className="w-full bg-green-200 rounded-full h-2 mt-2">
              <div
                className="bg-green-600 h-2 rounded-full"
                style={{ width: `${(score.positioning / 10) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white rounded-lg shadow-lg p-8 mb-6"
      >
        <h2 className="text-2xl font-bold text-[#1e3a5f] mb-6">IRC:SP:32-2023 Compliance</h2>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b-2 border-gray-200">
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Status</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Class</th>
                <th className="text-right py-3 px-4 font-semibold text-gray-700">Weight</th>
              </tr>
            </thead>
            <tbody>
              {ALL_CLASSES.map((className) => {
                const detected = score.details.detected_classes.includes(className);
                return (
                  <tr
                    key={className}
                    className={`border-b border-gray-100 ${
                      detected ? 'bg-green-50' : 'bg-red-50'
                    }`}
                  >
                    <td className="py-3 px-4">
                      {detected ? (
                        <CheckCircle className="w-5 h-5 text-green-600" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-600" />
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className={detected ? 'text-gray-900' : 'text-red-700 font-medium'}>
                        {formatClassName(className)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right text-gray-600">
                      {CLASS_WEIGHTS[className]}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-lg shadow-lg p-8"
        >
          <h3 className="text-xl font-bold text-green-700 mb-4">
            Detected Classes ({score.details.detected_classes.length})
          </h3>
          <div className="space-y-2">
            {score.details.detected_classes.map((className) => (
              <div
                key={className}
                className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200"
              >
                <span className="font-medium text-gray-900">{formatClassName(className)}</span>
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-lg shadow-lg p-8"
        >
          <h3 className="text-xl font-bold text-red-700 mb-4">
            Missing Classes ({score.details.missing_classes.length})
          </h3>
          <div className="space-y-2">
            {score.details.missing_classes.length > 0 ? (
              score.details.missing_classes.map((className) => (
                <div
                  key={className}
                  className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200"
                >
                  <span className="font-medium text-gray-900">{formatClassName(className)}</span>
                  <XCircle className="w-5 h-5 text-red-600" />
                </div>
              ))
            ) : (
              <div className="text-center text-gray-500 py-4">
                All classes detected!
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Score;
