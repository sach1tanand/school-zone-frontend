import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Video, Target, TrendingUp, Award, MessageSquare, RefreshCw, AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';
import LoadingSpinner from '../components/LoadingSpinner';
import { getStats, triggerRetraining, type StatsResponse } from '../services/api';
import { formatClassName } from '../utils/constants';
import type { ToastType } from '../components/Toast';

interface AdminProps {
  addToast: (message: string, type: ToastType) => void;
}

const Admin = ({ addToast }: AdminProps) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [retraining, setRetraining] = useState(false);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const data = await getStats();
      setStats(data);
      setLoading(false);
    } catch (error: any) {
      addToast(error.response?.data?.message || 'Failed to load stats', 'error');
      setLoading(false);
    }
  };

  const handleRetrain = async () => {
    if (!stats || stats.total_feedbacks < 10) {
      addToast('Need at least 10 feedbacks to trigger retraining', 'error');
      return;
    }

    setRetraining(true);
    try {
      await triggerRetraining();
      addToast('Retraining triggered successfully!', 'success');
      setRetraining(false);
    } catch (error: any) {
      addToast(error.response?.data?.message || 'Failed to trigger retraining', 'error');
      setRetraining(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <LoadingSpinner message="Loading admin dashboard..." size="lg" />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="text-center text-gray-600">No stats available</div>
      </div>
    );
  }

  const classCountsData = Object.entries(stats.class_counts).map(([name, count]) => ({
    name: formatClassName(name),
    count,
  }));

  const mockTimelineData = [
    { date: '2024-01', score: 6.5 },
    { date: '2024-02', score: 7.2 },
    { date: '2024-03', score: 7.8 },
    { date: '2024-04', score: stats.avg_safety_score },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-[#1e3a5f]">Admin Dashboard</h1>
        <button
          onClick={fetchStats}
          className="flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </button>
      </div>

      {stats.total_feedbacks >= 50 && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-[#f97316] text-white p-4 rounded-lg mb-6 flex items-center justify-between"
        >
          <div className="flex items-center">
            <AlertTriangle className="w-6 h-6 mr-3" />
            <div>
              <div className="font-bold">Ready for Retraining</div>
              <div className="text-sm">50+ feedbacks collected. Consider retraining the model.</div>
            </div>
          </div>
        </motion.div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0 }}
          className="bg-white rounded-lg shadow-lg p-6"
        >
          <div className="flex items-center justify-between mb-2">
            <Video className="w-8 h-8 text-blue-600" />
          </div>
          <div className="text-3xl font-bold text-gray-900">{stats.total_videos}</div>
          <div className="text-sm text-gray-600">Total Videos</div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-lg shadow-lg p-6"
        >
          <div className="flex items-center justify-between mb-2">
            <Target className="w-8 h-8 text-green-600" />
          </div>
          <div className="text-3xl font-bold text-gray-900">{stats.total_detections}</div>
          <div className="text-sm text-gray-600">Total Detections</div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-lg shadow-lg p-6"
        >
          <div className="flex items-center justify-between mb-2">
            <TrendingUp className="w-8 h-8 text-purple-600" />
          </div>
          <div className="text-3xl font-bold text-gray-900">
            {stats.avg_safety_score.toFixed(1)}
          </div>
          <div className="text-sm text-gray-600">Avg Safety Score</div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-lg shadow-lg p-6"
        >
          <div className="flex items-center justify-between mb-2">
            <Award className="w-8 h-8 text-yellow-600" />
          </div>
          <div className="text-3xl font-bold text-gray-900">
            {(stats.pass_rate * 100).toFixed(0)}%
          </div>
          <div className="text-sm text-gray-600">Pass Rate</div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white rounded-lg shadow-lg p-6"
        >
          <div className="flex items-center justify-between mb-2">
            <MessageSquare className="w-8 h-8 text-orange-600" />
          </div>
          <div className="text-3xl font-bold text-gray-900">{stats.total_feedbacks}</div>
          <div className="text-sm text-gray-600">Total Feedbacks</div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-white rounded-lg shadow-lg p-6"
        >
          <h2 className="text-xl font-bold text-[#1e3a5f] mb-6">Detections by Class</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={classCountsData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="name"
                angle={-45}
                textAnchor="end"
                height={120}
                interval={0}
                tick={{ fontSize: 10 }}
              />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#1e3a5f" />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-white rounded-lg shadow-lg p-6"
        >
          <h2 className="text-xl font-bold text-[#1e3a5f] mb-6">Safety Scores Over Time</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={mockTimelineData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis domain={[0, 10]} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="score"
                stroke="#f97316"
                strokeWidth={3}
                name="Safety Score"
              />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="bg-white rounded-lg shadow-lg p-6 mb-8"
      >
        <h2 className="text-xl font-bold text-[#1e3a5f] mb-6">Model Retraining</h2>
        <div className="flex items-center justify-between p-6 bg-gray-50 rounded-lg">
          <div>
            <div className="text-2xl font-bold text-gray-900 mb-2">
              {stats.total_feedbacks} Feedbacks Collected
            </div>
            <p className="text-gray-600">
              {stats.total_feedbacks >= 10
                ? 'Ready to trigger retraining'
                : `Need ${10 - stats.total_feedbacks} more feedbacks`}
            </p>
          </div>
          <button
            onClick={handleRetrain}
            disabled={stats.total_feedbacks < 10 || retraining}
            className={`flex items-center px-6 py-3 rounded-lg font-medium transition-colors ${
              stats.total_feedbacks >= 10 && !retraining
                ? 'bg-[#f97316] text-white hover:bg-[#ea580c]'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            {retraining ? (
              <>
                <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
                Retraining...
              </>
            ) : (
              <>
                <RefreshCw className="w-5 h-5 mr-2" />
                Trigger Retraining
              </>
            )}
          </button>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        className="bg-white rounded-lg shadow-lg p-6"
      >
        <h2 className="text-xl font-bold text-[#1e3a5f] mb-6">Class Performance</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b-2 border-gray-200">
                <th className="text-left py-3 px-4 font-semibold text-gray-700">Class</th>
                <th className="text-right py-3 px-4 font-semibold text-gray-700">Detections</th>
                <th className="text-right py-3 px-4 font-semibold text-gray-700">Percentage</th>
              </tr>
            </thead>
            <tbody>
              {classCountsData
                .sort((a, b) => b.count - a.count)
                .map((item) => (
                  <tr key={item.name} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-gray-900">{item.name}</td>
                    <td className="py-3 px-4 text-right text-gray-900">{item.count}</td>
                    <td className="py-3 px-4 text-right text-gray-600">
                      {((item.count / stats.total_detections) * 100).toFixed(1)}%
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
};

export default Admin;
