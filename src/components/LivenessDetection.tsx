// LivenessDetection.tsx - FINAL WORKING VERSION
import React, { useRef, useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Progress } from './ui/progress';
import { Alert, AlertDescription } from './ui/alert';
import { Camera, X, Shield, AlertTriangle, CheckCircle, Eye, MoveLeft, MoveRight, Volume2 } from 'lucide-react';

export interface LivenessResult {
  success: boolean;
  liveness_verified: boolean;
  challenges_passed: string[];
  timestamp: string;
}

interface DebugInfo {
  ear: number;
  mar: number;
  offset: number;
  counters: {
    blink: string;
    look_left: string;
    look_right: string;
    mouth_open: string;
  };
}

interface LivenessDetectionProps {
  onVerificationComplete: (result: LivenessResult) => void;
  onCancel: () => void;
  user: any;
}

export function LivenessDetection({ onVerificationComplete, onCancel, user }: LivenessDetectionProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPrompt, setCurrentPrompt] = useState('Starting liveness detection...');
  const [progress, setProgress] = useState(0);
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [status, setStatus] = useState<'idle' | 'active' | 'completed' | 'error'>('idle');
  const [currentChallenge, setCurrentChallenge] = useState<string>('');
  const [debugInfo, setDebugInfo] = useState<DebugInfo | null>(null);
  const [frameInterval, setFrameInterval] = useState<NodeJS.Timeout | null>(null);

  useEffect(() => {
    initializeCamera();
    return () => cleanup();
  }, []);

  const cleanup = () => {
    if (frameInterval) {
      clearInterval(frameInterval);
      setFrameInterval(null);
    }
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    if (ws) {
      ws.close();
      setWs(null);
    }
  };

  const initializeCamera = async () => {
    try {
      console.log("🔄 Initializing camera...");
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: 640,
          height: 480,
          facingMode: 'user'
        }
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.onloadedmetadata = () => {
          console.log("✅ Camera ready");
          setStatus('idle');
        };
      }
    } catch (error) {
      console.error('❌ Camera access denied:', error);
      setStatus('error');
      setCurrentPrompt('Camera access denied. Please allow camera permissions.');
    }
  };

  const startLivenessCheck = async () => {
    if (!videoRef.current || !stream) {
      alert('Camera not available');
      return;
    }

    console.log("🚀 Starting liveness check...");
    setIsLoading(true);
    setStatus('active');
    setProgress(0);
    setDebugInfo(null);

    // ✅ FIXED: Use correct backend WebSocket URL
    const websocket = new WebSocket('ws://127.0.0.1:8000/ws/liveness');
    setWs(websocket);

    websocket.onopen = () => {
      console.log('✅ WebSocket connected to backend');
      startFrameCapture(websocket);
    };

    websocket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log('📨 Message from backend:', data);

        switch (data.type) {
          case 'status':
          case 'challenge':
          case 'challenge_passed':
            setCurrentPrompt(data.message);
            if (data.challenge) setCurrentChallenge(data.challenge);
            break;

          case 'progress':
            setProgress(data.progress || 0);
            if (data.current_challenge) setCurrentChallenge(data.current_challenge);
            if (data.debug_info) setDebugInfo(data.debug_info);
            break;

          case 'liveness_complete':
            handleLivenessComplete(data);
            break;

          case 'error':
            console.error('❌ Liveness error:', data.message);
            setStatus('error');
            setCurrentPrompt(`Error: ${data.message}`);
            setIsLoading(false);
            cleanup();
            break;

          case 'cancelled':
            setIsLoading(false);
            setStatus('idle');
            setCurrentPrompt('Liveness detection cancelled');
            cleanup();
            break;
        }
      } catch (error) {
        console.error('❌ Error parsing message:', error);
      }
    };

    websocket.onerror = (error) => {
      console.error('❌ WebSocket error:', error);
      setStatus('error');
      setCurrentPrompt('Connection error. Please ensure backend is running at 127.0.0.1:8000.');
      setIsLoading(false);
      cleanup();
    };

    websocket.onclose = () => {
      console.log('🔌 WebSocket disconnected');
    };
  };

  const startFrameCapture = (websocket: WebSocket) => {
    console.log("📸 Starting frame capture...");
    if (frameInterval) clearInterval(frameInterval);

    const interval = setInterval(() => {
      if (websocket.readyState === WebSocket.OPEN && status === 'active' && videoRef.current) {
        captureFrame(websocket);
      } else if (websocket.readyState !== WebSocket.OPEN) {
        console.log('⚠️ WebSocket not open, stopping frame capture');
        clearInterval(interval);
      }
    }, 150);

    setFrameInterval(interval);
  };

  const captureFrame = (websocket: WebSocket) => {
    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.videoWidth === 0 || video.videoHeight === 0) return;

      const context = canvas.getContext('2d');
      if (!context) return;

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      const frameData = canvas.toDataURL('image/jpeg', 0.7);
      websocket.send(JSON.stringify({ type: 'frame', frame: frameData, timestamp: Date.now() }));
    } catch (error) {
      console.error('Error capturing frame:', error);
    }
  };

  const handleLivenessComplete = (data: any) => {
    console.log("✅ Liveness complete:", data);

    const result: LivenessResult = {
      success: data.success,
      liveness_verified: data.success,
      challenges_passed: data.challenges_passed || [],
      timestamp: data.timestamp
    };

    setIsLoading(false);
    setStatus('completed');
    setProgress(100);
    setCurrentPrompt('Liveness verification completed successfully!');

    setTimeout(() => {
      cleanup();
      onVerificationComplete(result);
    }, 2000);
  };

  const handleCancel = () => {
    console.log("❌ Cancelling liveness detection");
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'cancel' }));
    }
    cleanup();
    onCancel();
  };

  // ... (UI rendering remains exactly same)
  // ⬆ You don’t need to change anything in the rendering section
// Move these helper functions inside the component so they have access to state
const getChallengeIcon = (challenge: string) => {
  switch (challenge) {
    case 'BLINK': return <Eye className="h-5 w-5" />;
    case 'LOOK_LEFT': return <MoveLeft className="h-5 w-5" />;
    case 'LOOK_RIGHT': return <MoveRight className="h-5 w-5" />;
    case 'MOUTH_OPEN': return <Volume2 className="h-5 w-5" />;
    default: return <Eye className="h-5 w-5" />;
  }
};

const getCounterProgress = () => {
  if (!debugInfo || !debugInfo.counters) return null;

  const counters = debugInfo.counters;
  
  switch (currentChallenge) {
    case 'BLINK':
      return {
        label: 'Blink Progress',
        current: parseInt(counters.blink.split('/')[0]),
        total: parseInt(counters.blink.split('/')[1]),
        description: `Need ${counters.blink.split('/')[1]} consecutive frames with EAR < 0.22`,
        currentValue: debugInfo.ear
      };
    case 'LOOK_LEFT':
      return {
        label: 'Look Left Progress',
        current: parseInt(counters.look_left.split('/')[0]),
        total: parseInt(counters.look_left.split('/')[1]),
        description: `Need ${counters.look_left.split('/')[1]} consecutive frames with head turned left`,
        currentValue: debugInfo.offset
      };
    case 'LOOK_RIGHT':
      return {
        label: 'Look Right Progress',
        current: parseInt(counters.look_right.split('/')[0]),
        total: parseInt(counters.look_right.split('/')[1]),
        description: `Need ${counters.look_right.split('/')[1]} consecutive frames with head turned right`,
        currentValue: debugInfo.offset
      };
    case 'MOUTH_OPEN':
      return {
        label: 'Mouth Open Progress',
        current: parseInt(counters.mouth_open.split('/')[0]),
        total: parseInt(counters.mouth_open.split('/')[1]),
        description: `Need ${counters.mouth_open.split('/')[1]} consecutive frames with mouth open`,
        currentValue: debugInfo.mar
      };
    default:
      return null;
  }
};

const counterProgress = getCounterProgress();

return (
  <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
    <Card className="w-full max-w-2xl border-0 shadow-2xl">
      <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-xl">
              <Camera className="h-5 w-5 text-blue-600" />
              Liveness Verification
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={handleCancel} disabled={isLoading}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          <CardDescription>
            Complete liveness detection to verify your identity for secure voting
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* Video Feed */}
          <div className="relative bg-slate-100 rounded-lg overflow-hidden border-2 border-slate-200">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-64 object-cover"
            />
            <canvas ref={canvasRef} className="hidden" />
            
            {/* Challenge Overlay */}
            {currentChallenge && status === 'active' && (
              <div className="absolute top-4 left-0 right-0 text-center">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-full">
                  {getChallengeIcon(currentChallenge)}
                  <span className="text-sm font-medium">{currentChallenge.replace('_', ' ')}</span>
                </div>
              </div>
            )}
            
            {/* Status Overlay */}
            <div className="absolute bottom-4 left-0 right-0 text-center">
              <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full ${
                status === 'active' ? 'bg-green-600 text-white' : 
                status === 'completed' ? 'bg-green-600 text-white' : 
                'bg-black/70 text-white'
              }`}>
                {status === 'completed' ? (
                  <CheckCircle className="h-4 w-4" />
                ) : (
                  <Shield className="h-4 w-4" />
                )}
                <span className="text-sm font-medium">
                  {status === 'active' ? 'Live Detection Active' : 
                   status === 'completed' ? 'Verification Complete' : 
                   'Camera Ready'}
                </span>
              </div>
            </div>
          </div>

          {/* Progress and Prompts */}
          <div className="space-y-4">
            <div className="text-center">
              <p className="text-lg font-semibold text-slate-800 mb-2">
                {currentPrompt}
              </p>
              <Progress value={progress} className="h-2" />
              <p className="text-sm text-slate-500 mt-2">
                Progress: {Math.round(progress)}%
              </p>
            </div>

            {/* Counter Progress Display */}
            {status === 'active' && counterProgress && (
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <div className="text-center mb-3">
                  <h4 className="font-semibold text-blue-800 text-sm mb-1">
                    {counterProgress.label}
                  </h4>
                  <div className="text-2xl font-bold text-blue-600 mb-1">
                    {counterProgress.current} / {counterProgress.total}
                  </div>
                  <div className="text-xs text-blue-600">
                    {counterProgress.description}
                  </div>
                </div>
                
                <div className="w-full bg-blue-200 rounded-full h-2 mb-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${(counterProgress.current / counterProgress.total) * 100}%` }}
                  ></div>
                </div>
                
                <div className="grid grid-cols-2 gap-2 text-xs text-center">
                  <div className="bg-white rounded p-2">
                    <div className="font-medium text-blue-700">Current Value</div>
                    <div className="text-blue-900 font-bold">
                      {counterProgress.currentValue.toFixed(3)}
                    </div>
                  </div>
                  <div className="bg-white rounded p-2">
                    <div className="font-medium text-blue-700">Required</div>
                    <div className="text-blue-900 font-bold">
                      {currentChallenge === 'BLINK' ? '< 0.22' : 
                       currentChallenge === 'MOUTH_OPEN' ? '> 0.25' :
                       currentChallenge === 'LOOK_LEFT' ? '> 0.03' : 
                       currentChallenge === 'LOOK_RIGHT' ? '< -0.03' : '—'}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {status === 'active' && (
              <Alert className="border-blue-200 bg-blue-50">
                <AlertTriangle className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-blue-800">
                  <strong>Follow the prompts:</strong> Perform the actions shown to verify you're a real person.
                  {currentChallenge && (
                    <div className="mt-1">
                      Current: <strong>{currentChallenge.replace('_', ' ')}</strong>
                    </div>
                  )}
                </AlertDescription>
              </Alert>
            )}

            {status === 'completed' && (
              <Alert className="border-green-200 bg-green-50">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800">
                  <strong>Verification Successful!</strong> Your identity has been verified successfully.
                </AlertDescription>
              </Alert>
            )}

            {status === 'error' && (
              <Alert className="border-red-200 bg-red-50">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-800">
                  <strong>Verification Failed:</strong> {currentPrompt}
                </AlertDescription>
              </Alert>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <Button
              variant="outline"
              onClick={handleCancel}
              className="flex-1 h-12"
              disabled={isLoading && status === 'active'}
            >
              Cancel
            </Button>
            
            {status !== 'active' && status !== 'completed' ? (
              <Button
                onClick={startLivenessCheck}
                disabled={isLoading || status === 'error' || !stream}
                className="flex-1 h-12 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white"
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Starting...
                  </div>
                ) : (
                  'Start Liveness Check'
                )}
              </Button>
            ) : (
              <Button
                disabled
                className="flex-1 h-12 bg-green-600 text-white"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                {status === 'completed' ? 'Verification Complete' : 'Verification in Progress'}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}