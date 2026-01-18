import React, { useState, useRef } from 'react';

// Simple inline UI components to avoid missing dependencies
const Card = ({ children, className = '' }: any) => (
  <div className={`border rounded-lg p-4 bg-white shadow-sm ${className}`}>{children}</div>
);

const CardHeader = ({ children, className = '' }: any) => (
  <div className={`pb-4 ${className}`}>{children}</div>
);

const CardTitle = ({ children, className = '' }: any) => (
  <h3 className={`text-lg font-semibold ${className}`}>{children}</h3>
);

const CardDescription = ({ children, className = '' }: any) => (
  <p className={`text-gray-600 ${className}`}>{children}</p>
);

const CardContent = ({ children, className = '' }: any) => (
  <div className={className}>{children}</div>
);

const Button = ({ children, onClick, className = '', ...props }: any) => (
  <button 
    onClick={onClick}
    className={`bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors ${className}`}
    {...props}
  >
    {children}
  </button>
);

const Input = ({ ...props }: any) => (
  <input 
    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
    {...props}
  />
);

const Label = ({ children, ...props }: any) => (
  <label className="block text-sm font-medium text-gray-700 mb-1" {...props}>
    {children}
  </label>
);

interface User {
  name: string;
  email: string;
  mobile: string;
  citizenId: string;
}

interface VotingSignupProps {
  user: User;
  onVotingRegistrationComplete: (voterData: any) => void;
  onCancel: () => void;
}

interface VoterData {
  aadharNumber: string;
  voterID: string;
  fullName: string;
  age: number;
  dateOfBirth: string;
  mobile: string;
  otp: string;
  faceVerified: boolean;
}

export function VotingSignup({ user, onVotingRegistrationComplete, onCancel }: VotingSignupProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [faceVerified, setFaceVerified] = useState(false);
  const [showAadhar, setShowAadhar] = useState(false);

  const [voterData, setVoterData] = useState<VoterData>({
    aadharNumber: '',
    voterID: '',
    fullName: user.name,
    age: 0,
    dateOfBirth: '',
    mobile: user.mobile,
    otp: '',
    faceVerified: false
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const DEMO_OTP = '654321';
  const totalSteps = 4;

  const validateStep1 = () => {
    const newErrors: Record<string, string> = {};
    
    if (!voterData.aadharNumber.trim()) {
      newErrors.aadharNumber = 'Aadhar number is required';
    } else if (!/^\d{12}$/.test(voterData.aadharNumber)) {
      newErrors.aadharNumber = 'Please enter a valid 12-digit Aadhar number';
    }
    
    if (!voterData.voterID.trim()) {
      newErrors.voterID = 'Voter ID is required';
    }
    
    if (!voterData.fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    }
    
    if (!voterData.dateOfBirth) {
      newErrors.dateOfBirth = 'Date of birth is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = () => {
    const newErrors: Record<string, string> = {};
    
    if (!voterData.otp.trim()) {
      newErrors.otp = 'OTP is required';
    } else if (voterData.otp !== DEMO_OTP) {
      newErrors.otp = `Invalid OTP. For demo, use: ${DEMO_OTP}`;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field: string, value: string) => {
    setVoterData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const sendOTP = async () => {
    if (!validateStep1()) return;
    
    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 2000));
    setOtpSent(true);
    setCurrentStep(2);
    setIsLoading(false);
  };

  const verifyOTP = async () => {
    if (!validateStep2()) return;
    
    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    setCurrentStep(3);
    setIsLoading(false);
  };

  const startFaceVerification = async () => {
    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 3000));
    setFaceVerified(true);
    setVoterData(prev => ({ ...prev, faceVerified: true }));
    setIsLoading(false);
    
    setTimeout(() => {
      setCurrentStep(4);
    }, 1500);
  };

  const completeRegistration = async () => {
    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    onVotingRegistrationComplete({
      ...voterData,
      voterID: voterData.voterID.toUpperCase(),
      registrationId: `VR${Math.random().toString().substr(2, 8)}`,
      registrationDate: new Date().toISOString(),
      eligibilityVerified: true
    });
  };

  const getStepProgress = () => {
    return (currentStep / totalSteps) * 100;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md border-0 shadow-2xl">
        <CardHeader className="text-center pb-6">
          <CardTitle className="text-2xl text-slate-800 mb-2">
            Voting Registration
          </CardTitle>
          <CardDescription className="text-slate-600">
            Step {currentStep} of {totalSteps}
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {currentStep === 1 && (
            <>
              <div>
                <Label htmlFor="aadharNumber">Aadhar Number</Label>
                <div className="relative">
                  <Input
                    id="aadharNumber"
                    type={showAadhar ? "text" : "password"}
                    placeholder="Enter 12-digit Aadhar number"
                    value={voterData.aadharNumber}
                    onChange={(e: any) => handleInputChange('aadharNumber', e.target.value.replace(/\D/g, '').slice(0, 12))}
                  />
                  <button
                    type="button"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => setShowAadhar(!showAadhar)}
                  >
                    {showAadhar ? '🙈' : '👁️'}
                  </button>
                </div>
                {errors.aadharNumber && (
                  <p className="text-red-500 text-sm mt-1">{errors.aadharNumber}</p>
                )}
              </div>

              <div>
                <Label htmlFor="voterID">Voter ID</Label>
                <Input
                  id="voterID"
                  placeholder="Enter Voter ID"
                  value={voterData.voterID}
                  onChange={(e: any) => handleInputChange('voterID', e.target.value.toUpperCase().slice(0, 10))}
                />
                {errors.voterID && (
                  <p className="text-red-500 text-sm mt-1">{errors.voterID}</p>
                )}
              </div>

              <div>
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  placeholder="Enter full name"
                  value={voterData.fullName}
                  onChange={(e: any) => handleInputChange('fullName', e.target.value)}
                />
                {errors.fullName && (
                  <p className="text-red-500 text-sm mt-1">{errors.fullName}</p>
                )}
              </div>

              <div>
                <Label htmlFor="dateOfBirth">Date of Birth</Label>
                <Input
                  id="dateOfBirth"
                  type="date"
                  value={voterData.dateOfBirth}
                  onChange={(e: any) => handleInputChange('dateOfBirth', e.target.value)}
                  max={new Date(Date.now() - 18 * 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}
                />
                {errors.dateOfBirth && (
                  <p className="text-red-500 text-sm mt-1">{errors.dateOfBirth}</p>
                )}
              </div>

              <div className="flex gap-3 pt-4">
                <Button 
                  variant="outline"
                  onClick={onCancel}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button 
                  onClick={sendOTP}
                  disabled={isLoading}
                  className="flex-1"
                >
                  {isLoading ? 'Verifying...' : 'Verify & Send OTP'}
                </Button>
              </div>
            </>
          )}

          {currentStep === 2 && (
            <>
              <div className="text-center space-y-4">
                <div className="text-4xl">📱</div>
                <div>
                  <p className="text-slate-700 mb-2">OTP sent to registered mobile</p>
                  <div className="bg-slate-100 rounded-lg p-2">
                    +91 {voterData.mobile}
                  </div>
                </div>
              </div>

              <div>
                <Label htmlFor="otp">Enter OTP</Label>
                <Input
                  id="otp"
                  type="text"
                  placeholder="Enter 6-digit OTP"
                  value={voterData.otp}
                  onChange={(e: any) => handleInputChange('otp', e.target.value.replace(/\D/g, '').slice(0, 6))}
                  maxLength={6}
                />
                {errors.otp && (
                  <p className="text-red-500 text-sm mt-1">{errors.otp}</p>
                )}
                <p className="text-sm text-gray-500 mt-2">
                  Demo OTP: <span className="font-mono">{DEMO_OTP}</span>
                </p>
              </div>

              <div className="flex gap-3 pt-4">
                <Button 
                  variant="outline"
                  onClick={() => setCurrentStep(1)}
                  disabled={isLoading}
                  className="flex-1"
                >
                  Back
                </Button>
                <Button 
                  onClick={verifyOTP}
                  disabled={isLoading}
                  className="flex-1"
                >
                  {isLoading ? 'Verifying...' : 'Verify OTP'}
                </Button>
              </div>
            </>
          )}

          {currentStep === 3 && (
            <>
              <div className="text-center space-y-6">
                <div className="text-4xl">📷</div>
                
                <div>
                  <h3 className="text-xl font-semibold text-slate-800 mb-2">Face Verification</h3>
                  <p className="text-slate-600">We need to verify your identity</p>
                </div>

                {!faceVerified ? (
                  <div className="bg-slate-50 rounded-lg p-8">
                    <div className="w-32 h-32 bg-slate-200 rounded-full mx-auto mb-4 flex items-center justify-center">
                      <span className="text-4xl">👤</span>
                    </div>
                    <p className="text-slate-600 text-sm">Click below to start face verification</p>
                  </div>
                ) : (
                  <div className="bg-green-50 rounded-lg p-8 border border-green-200">
                    <div className="w-32 h-32 bg-green-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                      <span className="text-4xl">✅</span>
                    </div>
                    <p className="text-green-700 font-medium">Face verification successful!</p>
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-4">
                <Button 
                  variant="outline"
                  onClick={() => setCurrentStep(2)}
                  disabled={isLoading}
                  className="flex-1"
                >
                  Back
                </Button>
                {!faceVerified ? (
                  <Button 
                    onClick={startFaceVerification}
                    disabled={isLoading}
                    className="flex-1"
                  >
                    {isLoading ? 'Scanning...' : 'Start Verification'}
                  </Button>
                ) : (
                  <Button 
                    onClick={() => setCurrentStep(4)}
                    className="flex-1"
                  >
                    Continue
                  </Button>
                )}
              </div>
            </>
          )}

          {currentStep === 4 && (
            <>
              <div className="text-center space-y-4">
                <div className="text-4xl">✅</div>
                <div>
                  <h3 className="text-xl font-semibold text-slate-800 mb-2">Registration Complete</h3>
                  <p className="text-slate-600">Review your information</p>
                </div>
              </div>

              <div className="bg-slate-50 rounded-lg p-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-600">Name:</span>
                  <span className="font-medium">{voterData.fullName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Voter ID:</span>
                  <span className="font-medium">{voterData.voterID.toUpperCase()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Mobile:</span>
                  <span className="font-medium">+91 {voterData.mobile}</span>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button 
                  variant="outline"
                  onClick={() => setCurrentStep(3)}
                  disabled={isLoading}
                  className="flex-1"
                >
                  Back
                </Button>
                <Button 
                  onClick={completeRegistration}
                  disabled={isLoading}
                  className="flex-1"
                >
                  {isLoading ? 'Registering...' : 'Complete Registration'}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}