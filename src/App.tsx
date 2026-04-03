import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import { ToastContainer } from './components/Toast';
import { useToast } from './hooks/useToast';
import Home from './pages/Home';
import Analysis from './pages/Analysis';
import Score from './pages/Score';
import Feedback from './pages/Feedback';
import Admin from './pages/Admin';

function App() {
  const { toasts, addToast, removeToast } = useToast();

  return (
    <Router>
      <div className="min-h-screen bg-gray-100">
        <Navbar />
        <ToastContainer toasts={toasts} removeToast={removeToast} />
        <Routes>
          <Route path="/" element={<Home addToast={addToast} />} />
          <Route path="/analysis/:videoId" element={<Analysis addToast={addToast} />} />
          <Route path="/score/:videoId" element={<Score addToast={addToast} />} />
          <Route path="/feedback/:videoId" element={<Feedback addToast={addToast} />} />
          <Route path="/admin" element={<Admin addToast={addToast} />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
