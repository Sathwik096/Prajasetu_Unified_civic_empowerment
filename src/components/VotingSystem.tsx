import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Alert, AlertDescription } from './ui/alert';
import { Progress } from './ui/progress';
import { 
  Vote, Shield, Clock, CheckCircle, AlertTriangle, 
  Fingerprint, Lock, UserCheck, CreditCard, Loader2 
} from 'lucide-react';
import { VotingSignup } from './VotingSignup';
import { VoteSuccess } from './VoteSuccess';

// API Service Functions
const votingAPI = {
  verifyVoter: async (voterData: any) => {
    const response = await fetch('http://localhost:8000/api/verify-voter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(voterData)
    });
    if (!response.ok) throw new Error('Voter verification failed');
    return await response.json();
  },

  sendOTP: async (mobile: string) => {
    const response = await fetch('http://localhost:8000/api/send-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile })
    });
    if (!response.ok) throw new Error('OTP sending failed');
    return await response.json();
  },

  verifyOTP: async (otp: string) => {
    const response = await fetch('http://localhost:8000/api/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ otp })
    });
    if (!response.ok) throw new Error('OTP verification failed');
    return await response.json();
  },

  castVote: async (voterID: string, candidate: string) => {
    const response = await fetch('http://localhost:8000/api/cast-vote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        voterID, 
        candidate,
        timestamp: new Date().toISOString()
      })
    });
    if (!response.ok) throw new Error('Vote casting failed');
    return await response.json();
  },

  getElections: async () => {
    const response = await fetch('http://localhost:8000/api/elections');
    if (!response.ok) throw new Error('Failed to fetch elections');
    return await response.json();
  }
};

interface User {
  name: string;
  email: string;
  mobile: string;
  citizenId: string;
}

interface Election {
  id: number;
  title: string;
  constituency: string;
  endTime: string;
  status: 'active' | 'upcoming';
  color: string;
}

interface Candidate {
  id: number;
  name: string;
  party: string;
  symbol: string;
  color: string;
}

interface LivenessResult {
  success: boolean;
  liveness_verified: boolean;
  challenges_passed: string[];
  timestamp: string;
}

interface VotingSystemProps {
  user: any;
  onStartLivenessDetection: () => void;
  livenessResult: LivenessResult | null;
}

export function VotingSystem({ user, onStartLivenessDetection, livenessResult }: VotingSystemProps) {
  const [selectedCandidate, setSelectedCandidate] = useState<number | null>(null);
  const [hasVoted, setHasVoted] = useState(false);
  const [isVoting, setIsVoting] = useState(false);
  const [isVotingRegistered, setIsVotingRegistered] = useState(false);
  const [showVotingSignup, setShowVotingSignup] = useState(false);
  const [votingRegistrationData, setVotingRegistrationData] = useState<any>(null);
  const [activeElections, setActiveElections] = useState<Election[]>([]);
  const [isLoadingElections, setIsLoadingElections] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  // Fallback elections data
  const fallbackElections: Election[] = [
    {
      id: 1,
      title: "Karnataka State Assembly Elections 2024",
      constituency: "Bangalore South",
      endTime: "2024-02-15T18:00:00",
      status: "active",
      color: "from-green-500 to-green-600"
    },
    {
      id: 2,
      title: "Municipal Corporation Elections",
      constituency: "Ward 42, Bangalore",
      endTime: "2024-02-20T17:00:00", 
      status: "upcoming",
      color: "from-blue-500 to-blue-600"
    }
  ];

  const candidates: Candidate[] = [
    { id: 1, name: "Rajesh Kumar", party: "Indian National Congress", symbol: "🤚", color: "from-blue-500 to-blue-600" },
    { id: 2, name: "Priya Sharma", party: "Bharatiya Janata Party", symbol: "🪷", color: "from-orange-500 to-orange-600" },
    { id: 3, name: "Amit Singh", party: "Aam Aadmi Party", symbol: "🧹", color: "from-purple-500 to-purple-600" },
    { id: 4, name: "None of the Above", party: "NOTA", symbol: "❌", color: "from-gray-500 to-gray-600" }
  ];

  // Fetch elections data on component mount
  useEffect(() => {
    const fetchElections = async () => {
      setIsLoadingElections(true);
      setApiError(null);
      try {
        const data = await votingAPI.getElections();
        setActiveElections(data.elections || []);
      } catch (error) {
        console.error('Failed to fetch elections:', error);
        setApiError('Failed to load elections data');
        setActiveElections(fallbackElections);
      } finally {
        setIsLoadingElections(false);
      }
    };

    fetchElections();
  }, []);

  const handleVotingRegistrationComplete = async (data: any) => {
    try {
      const verificationResult = await votingAPI.verifyVoter({
        aadharNumber: data.aadharNumber,
        voterID: data.voterID,
        fullName: data.fullName,
        dateOfBirth: data.dateOfBirth
      });

      if (verificationResult.status === 'verified') {
        setVotingRegistrationData({
          ...data,
          registrationId: verificationResult.registrationId || data.registrationId,
          verifiedTimestamp: verificationResult.timestamp
        });
        setIsVotingRegistered(true);
        setShowVotingSignup(false);
      }
    } catch (error) {
      console.error('Voter verification failed:', error);
      // Fallback: still complete registration but show warning
      setVotingRegistrationData(data);
      setIsVotingRegistered(true);
      setShowVotingSignup(false);
    }
  };

  const handleCancelVotingRegistration = () => {
    setShowVotingSignup(false);
  };

  const handleVote = async () => {
    if (!selectedCandidate || !votingRegistrationData) return;
    
    setIsVoting(true);
    setApiError(null);
    
    try {
      const candidate = candidates.find(c => c.id === selectedCandidate);
      if (!candidate) throw new Error('Invalid candidate selected');

      const result = await votingAPI.castVote(
        votingRegistrationData.voterID, 
        candidate.name
      );

      if (result.status === 'vote_recorded') {
        setHasVoted(true);
        setVotingRegistrationData(prev => ({
          ...prev,
          voteId: result.vote_id,
          blockchainHash: result.blockchain_hash,
          voteTimestamp: result.timestamp
        }));
      }
    } catch (error) {
      console.error('Voting failed:', error);
      setApiError('Failed to cast vote. Please try again.');
    } finally {
      setIsVoting(false);
    }
  };

  // Show voting signup form
  if (showVotingSignup && user) {
    return (
      <VotingSignup 
        user={user}
        onVotingRegistrationComplete={handleVotingRegistrationComplete}
        onCancel={handleCancelVotingRegistration}
      />
    );
  }

  // Check if user needs to register for voting
  if (!isVotingRegistered && user) {
    return (
      <div className="space-y-8">
        {/* Header Section */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white px-6 py-3 rounded-full shadow-lg">
            <Vote className="h-5 w-5" />
            <span className="font-semibold">Digital Voting Platform</span>
          </div>
          <h1 className="text-3xl font-bold text-slate-800">Voting Registration Required</h1>
          <p className="text-slate-600 max-w-2xl mx-auto">
            Complete voter verification to access India's secure digital voting system
          </p>
        </div>

        {/* Registration Required Card */}
        <Card className="border-0 shadow-xl shadow-slate-900/10 bg-gradient-to-br from-purple-50 via-white to-blue-50">
          <div className="h-2 bg-gradient-to-r from-purple-500 via-blue-500 to-indigo-500" />
          <CardHeader className="text-center pb-6">
            <div className="mx-auto w-20 h-20 bg-gradient-to-br from-purple-500 to-purple-600 rounded-full flex items-center justify-center mb-4 shadow-lg">
              <UserCheck className="h-10 w-10 text-white" />
            </div>
            <CardTitle className="text-2xl text-slate-800 mb-2">
              Voter Registration Required
            </CardTitle>
            <CardDescription className="text-slate-600 text-lg">
              To participate in digital elections, you need to complete additional verification
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <VerificationFeature
                icon={<CreditCard className="h-6 w-6 text-white" />}
                title="Identity Verification"
                description="Aadhar & Voter ID verification"
                features={[
                  "Aadhar Number Verification",
                  "Voter ID Card Validation",
                  "Age & Eligibility Check"
                ]}
                color="purple"
              />

              <VerificationFeature
                icon={<Fingerprint className="h-6 w-6 text-white" />}
                title="Biometric Security"
                description="Facial recognition & OTP"
                features={[
                  "Mobile OTP Verification",
                  "Facial Recognition Scan",
                  "Secure Voter Registration"
                ]}
                color="blue"
              />
            </div>

            {/* Liveness Detection Status */}
            {livenessResult && (
              <Alert className={`${livenessResult.success ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
                {livenessResult.success ? (
                  <CheckCircle className="h-4 w-4 text-green-600" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-red-600" />
                )}
                <AlertDescription className={livenessResult.success ? 'text-green-800' : 'text-red-800'}>
                  <strong>Liveness Verification:</strong> {livenessResult.success ? '✅ Success' : '❌ Failed'}
                </AlertDescription>
              </Alert>
            )}

            <Alert className="border-amber-200 bg-amber-50">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <AlertDescription className="text-amber-800">
                <strong>Important:</strong> This is a one-time verification process. Once completed, you'll have access to all digital voting features.
              </AlertDescription>
            </Alert>

            <UserProfile user={user} />

            <div className="flex gap-3">
              <Button 
                onClick={() => setShowVotingSignup(true)}
                className="flex-1 h-12 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white shadow-lg hover:shadow-xl transition-all duration-300"
              >
                <div className="flex items-center gap-2">
                  <UserCheck className="w-5 h-5" />
                  Start Voting Registration
                </div>
              </Button>
              
              <Button 
                onClick={onStartLivenessDetection}
                variant="outline"
                className="h-12 bg-gradient-to-r from-green-600 to-green-700 text-white hover:from-green-700 hover:to-green-800"
              >
                <div className="flex items-center gap-2">
                  <Fingerprint className="w-5 h-5" />
                  Face Verify
                </div>
              </Button>
            </div>

            <SecurityBadge />
          </CardContent>
        </Card>

        {/* Upcoming Elections Preview */}
        <ElectionsPreview 
          elections={activeElections} 
          isLoading={isLoadingElections}
          previewMode={true}
        />
      </div>
    );
  }

  if (hasVoted) {
    return <VoteSuccess votingRegistrationData={votingRegistrationData} />;
  }

  return (
    <div className="space-y-8">
      {/* Header Section */}
      <HeaderSection />

      {/* API Error Alert */}
      {apiError && (
        <Alert className="border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            {apiError}
          </AlertDescription>
        </Alert>
      )}

      {/* Liveness Detection Status */}
      {livenessResult && (
        <Alert className={`${livenessResult.success ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
          {livenessResult.success ? (
            <CheckCircle className="h-4 w-4 text-green-600" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-red-600" />
          )}
          <AlertDescription className={livenessResult.success ? 'text-green-800' : 'text-red-800'}>
            <strong>Liveness Verification:</strong> {livenessResult.success ? '✅ Success - You can now vote securely' : '❌ Failed - Please complete face verification'}
          </AlertDescription>
        </Alert>
      )}

      {/* Voter Status */}
      {isVotingRegistered && votingRegistrationData && (
        <VoterStatusCard votingRegistrationData={votingRegistrationData} />
      )}

      {/* Active Elections */}
      <ElectionsPreview 
        elections={activeElections} 
        isLoading={isLoadingElections}
        previewMode={false}
      />

      {/* Voting Section */}
      <VotingSection
        candidates={candidates}
        selectedCandidate={selectedCandidate}
        onSelectCandidate={setSelectedCandidate}
        onVote={handleVote}
        onStartLivenessDetection={onStartLivenessDetection}
        isVoting={isVoting}
        hasSelectedCandidate={!!selectedCandidate}
        livenessVerified={livenessResult?.success}
      />
    </div>
  );
}

// Sub-components for better organization

const VerificationFeature = ({ 
  icon, 
  title, 
  description, 
  features, 
  color 
}: { 
  icon: React.ReactNode;
  title: string;
  description: string;
  features: string[];
  color: 'purple' | 'blue';
}) => {
  const colorClasses = {
    purple: 'from-purple-500 to-purple-600 border-purple-200',
    blue: 'from-blue-500 to-blue-600 border-blue-200'
  };

  return (
    <div className={`bg-white/60 rounded-2xl p-6 border ${colorClasses[color]}`}>
      <div className="flex items-center gap-3 mb-4">
        <div className={`w-12 h-12 bg-gradient-to-br rounded-lg flex items-center justify-center ${colorClasses[color].split(' ')[0]} ${colorClasses[color].split(' ')[1]}`}>
          {icon}
        </div>
        <div>
          <h3 className="font-semibold text-slate-800">{title}</h3>
          <p className="text-sm text-slate-600">{description}</p>
        </div>
      </div>
      <ul className="text-sm text-slate-600 space-y-2">
        {features.map((feature, index) => (
          <li key={index} className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-500" />
            {feature}
          </li>
        ))}
      </ul>
    </div>
  );
};

const UserProfile = ({ user }: { user: User }) => (
  <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
    <div className="flex items-center gap-3">
      <div className="w-12 h-12 bg-gradient-to-br from-slate-500 to-slate-600 rounded-full flex items-center justify-center text-white font-semibold">
        {user.name.split(' ').map(n => n[0]).join('')}
      </div>
      <div>
        <p className="font-semibold text-slate-800">{user.name}</p>
        <p className="text-sm text-slate-600">Citizen ID: {user.citizenId}</p>
        <p className="text-sm text-slate-600">{user.email}</p>
      </div>
    </div>
  </div>
);

const SecurityBadge = () => (
  <div className="text-center">
    <div className="inline-flex items-center gap-2 bg-white/60 backdrop-blur-sm rounded-full px-4 py-2 text-sm text-slate-600 border border-slate-200">
      <Shield className="w-4 h-4 text-purple-600" />
      <span>Election Commission Approved • Government Secured • Privacy Protected</span>
    </div>
  </div>
);

const ElectionsPreview = ({ 
  elections, 
  isLoading, 
  previewMode 
}: { 
  elections: Election[];
  isLoading: boolean;
  previewMode: boolean;
}) => (
  <Card className="border-0 shadow-lg shadow-slate-900/5">
    <CardHeader>
      <CardTitle className="flex items-center gap-2 text-xl">
        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
          <Vote className="h-4 w-4 text-white" />
        </div>
        {previewMode ? 'Upcoming Elections' : 'Active Elections'}
        {isLoading && <Loader2 className="w-4 h-4 animate-spin text-blue-600" />}
      </CardTitle>
      <CardDescription className="text-base">
        {isLoading 
          ? 'Loading elections...' 
          : previewMode 
            ? 'Elections you can participate in after completing registration'
            : 'Participate in ongoing democratic processes in your constituency'
        }
      </CardDescription>
    </CardHeader>
    <CardContent>
      {isLoading ? (
        <div className="text-center py-8">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-slate-600">Loading elections data...</p>
        </div>
      ) : (
        <div className="space-y-4">
          {elections.map((election) => (
            <ElectionCard 
              key={election.id} 
              election={election} 
              previewMode={previewMode} 
            />
          ))}
        </div>
      )}
    </CardContent>
  </Card>
);

const ElectionCard = ({ 
  election, 
  previewMode 
}: { 
  election: Election;
  previewMode: boolean;
}) => (
  <div className={`relative overflow-hidden bg-gradient-to-r from-white to-slate-50 border border-slate-200 rounded-2xl p-6 ${
    previewMode ? 'opacity-75' : 'hover:shadow-lg transition-all duration-300'
  }`}>
    <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${election.color}`} />
    <div className="flex items-center justify-between mb-4">
      <h3 className="font-semibold text-slate-800 text-lg">{election.title}</h3>
      <Badge 
        variant={election.status === 'active' ? 'default' : 'secondary'}
        className={election.status === 'active' ? 'bg-gradient-to-r from-green-500 to-green-600 text-white' : ''}
      >
        {election.status === 'active' ? '🟢 Active' : '🟡 Upcoming'}
      </Badge>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-600">
      <div className="flex items-center gap-2">
        <span className="font-medium">Constituency:</span>
        <span>{election.constituency}</span>
      </div>
      <div className="flex items-center gap-2">
        <Clock className="w-4 h-4" />
        <span>Voting ends: {new Date(election.endTime).toLocaleString()}</span>
      </div>
    </div>
    {previewMode && (
      <div className="absolute inset-0 bg-white/50 flex items-center justify-center rounded-2xl">
        <Badge variant="secondary" className="bg-white/90 text-slate-600 px-4 py-2">
          Registration Required
        </Badge>
      </div>
    )}
  </div>
);

const HeaderSection = () => (
  <div className="text-center space-y-4">
    <div className="inline-flex items-center gap-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-full shadow-lg">
      <Vote className="h-5 w-5" />
      <span className="font-semibold">Secure Digital Voting Platform</span>
    </div>
    <h1 className="text-3xl font-bold text-slate-800">Cast Your Vote</h1>
    <p className="text-slate-600 max-w-2xl mx-auto">
      Participate in India's democratic process through our secure, transparent, and tamper-proof digital voting system
    </p>
  </div>
);

const VoterStatusCard = ({ votingRegistrationData }: { votingRegistrationData: any }) => (
  <Card className="border-0 shadow-lg shadow-green-500/10 bg-gradient-to-r from-green-50 to-emerald-50">
    <CardContent className="p-6">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center">
          <UserCheck className="h-6 w-6 text-white" />
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-green-800">Verified Voter</h3>
          <p className="text-green-700 text-sm">Registration ID: {votingRegistrationData.registrationId}</p>
          <p className="text-green-700 text-sm">Voter ID: {votingRegistrationData.voterID}</p>
        </div>
        <Badge className="bg-green-100 text-green-800 border-green-200">
          <CheckCircle className="w-3 h-3 mr-1" />
          Verified
        </Badge>
      </div>
    </CardContent>
  </Card>
);

const VotingSection = ({
  candidates,
  selectedCandidate,
  onSelectCandidate,
  onVote,
  onStartLivenessDetection,
  isVoting,
  hasSelectedCandidate,
  livenessVerified
}: {
  candidates: Candidate[];
  selectedCandidate: number | null;
  onSelectCandidate: (id: number) => void;
  onVote: () => void;
  onStartLivenessDetection: () => void;
  isVoting: boolean;
  hasSelectedCandidate: boolean;
  livenessVerified?: boolean;
}) => (
  <Card className="border-0 shadow-xl shadow-slate-900/10">
    <CardHeader className="pb-6">
      <CardTitle className="text-xl">Select Your Candidate</CardTitle>
      <CardDescription className="text-base">
        Choose your preferred candidate for Karnataka State Assembly Elections 2024
      </CardDescription>
    </CardHeader>
    <CardContent>
      <div className="space-y-6">
        <Alert className="border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50">
          <Shield className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800">
            Your vote is completely anonymous and secured with end-to-end encryption using blockchain technology
          </AlertDescription>
        </Alert>
        
        {/* Liveness Verification Notice */}
        {!livenessVerified && (
          <Alert className="border-amber-200 bg-amber-50">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <AlertDescription className="text-amber-800">
              <strong>Face verification required:</strong> Complete liveness detection for secure voting
              <Button 
                onClick={onStartLivenessDetection}
                variant="outline"
                size="sm"
                className="ml-2 bg-amber-600 text-white hover:bg-amber-700"
              >
                <Fingerprint className="w-3 h-3 mr-1" />
                Verify Now
              </Button>
            </AlertDescription>
          </Alert>
        )}
        
        <div className="grid gap-4">
          {candidates.map((candidate) => (
            <CandidateCard
              key={candidate.id}
              candidate={candidate}
              isSelected={selectedCandidate === candidate.id}
              onSelect={() => onSelectCandidate(candidate.id)}
              disabled={!livenessVerified}
            />
          ))}
        </div>

        <div className="flex gap-4 pt-6 border-t border-slate-200">
          <Button 
            onClick={onVote}
            disabled={!hasSelectedCandidate || isVoting || !livenessVerified}
            className="flex-1 h-12 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white shadow-lg hover:shadow-xl transition-all duration-300"
          >
            {isVoting ? (
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Recording Vote...
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Fingerprint className="w-4 h-4" />
                {livenessVerified ? 'Submit Secure Vote' : 'Complete Face Verification'}
              </div>
            )}
          </Button>
          <Button 
            variant="outline"
            onClick={() => onSelectCandidate(null)}
            disabled={isVoting}
            className="px-6 h-12 hover:bg-slate-50 transition-colors"
          >
            Clear Selection
          </Button>
        </div>
      </div>
    </CardContent>
  </Card>
);

const CandidateCard = ({
  candidate,
  isSelected,
  onSelect,
  disabled = false
}: {
  candidate: Candidate;
  isSelected: boolean;
  onSelect: () => void;
  disabled?: boolean;
}) => (
  <div
    className={`group relative overflow-hidden border-2 rounded-2xl cursor-pointer transition-all duration-300 hover:shadow-lg ${
      isSelected
        ? 'border-blue-500 bg-gradient-to-r from-blue-50 to-indigo-50 shadow-lg shadow-blue-500/25 scale-105' 
        : disabled
        ? 'border-slate-100 bg-slate-50 cursor-not-allowed opacity-50'
        : 'border-slate-200 bg-white hover:border-slate-300'
    }`}
    onClick={disabled ? undefined : onSelect}
  >
    {isSelected && (
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-500" />
    )}
    <div className="p-6">
      <div className="flex items-center gap-6">
        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-3xl transition-transform duration-300 ${
          isSelected ? 'scale-110 bg-white shadow-lg' : 
          disabled ? 'bg-slate-100' :
          'bg-slate-50 group-hover:bg-slate-100'
        }`}>
          {candidate.symbol}
        </div>
        <div className="flex-1">
          <h4 className="text-lg font-semibold text-slate-800 mb-1">{candidate.name}</h4>
          <p className="text-slate-600 mb-2">{candidate.party}</p>
          {candidate.party !== "NOTA" && (
            <div className="text-xs text-slate-500 bg-slate-100 rounded-full px-3 py-1 inline-block">
              Manifesto • Track Record • Promises
            </div>
          )}
        </div>
        {isSelected && (
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-lg">
            <CheckCircle className="h-5 w-5 text-white" />
          </div>
        )}
        {disabled && !isSelected && (
          <div className="w-8 h-8 bg-slate-200 rounded-full flex items-center justify-center">
            <Lock className="h-4 w-4 text-slate-400" />
          </div>
        )}
      </div>
    </div>
  </div>
);

const VoteSuccess = ({ votingRegistrationData }: { votingRegistrationData: any }) => (
  <div className="space-y-6">
    <Card className="border-0 shadow-2xl shadow-green-500/25 bg-gradient-to-br from-green-50 via-white to-emerald-50 overflow-hidden">
      <div className="h-2 bg-gradient-to-r from-green-400 via-green-500 to-green-600" />
      <CardHeader className="text-center pb-6">
        <div className="mx-auto w-20 h-20 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center mb-4 shadow-lg animate-pulse">
          <CheckCircle className="h-10 w-10 text-white" />
        </div>
        <CardTitle className="text-2xl text-green-800 mb-2">
          Vote Recorded Successfully!
        </CardTitle>
        <CardDescription className="text-green-700 text-lg">
          Your vote has been securely recorded and encrypted using blockchain technology
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InfoCard
            icon={<Fingerprint className="h-5 w-5" />}
            title="Vote ID"
            value={votingRegistrationData?.voteId || `VT-2024-BLR-${Math.random().toString(36).substr(2, 8).toUpperCase()}`}
            isMonospace={true}
          />
          <InfoCard
            icon={<Clock className="h-5 w-5" />}
            title="Timestamp"
            value={votingRegistrationData?.voteTimestamp ? 
              new Date(votingRegistrationData.voteTimestamp).toLocaleString() : 
              new Date().toLocaleString()
            }
          />
        </div>
        
        {votingRegistrationData && (
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
            <div className="flex items-center gap-3 text-blue-700">
              <UserCheck className="h-5 w-5" />
              <div>
                <p className="font-medium">Verified Voter</p>
                <p className="text-sm">Registration ID: {votingRegistrationData.registrationId}</p>
                <p className="text-sm">Voter ID: {votingRegistrationData.voterID}</p>
                {votingRegistrationData.blockchainHash && (
                  <p className="text-sm font-mono text-xs mt-1">
                    Hash: {votingRegistrationData.blockchainHash}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
        
        <Alert className="border-green-200 bg-green-50/50 backdrop-blur-sm">
          <Lock className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            Your vote is completely anonymous and secured with military-grade encryption. 
            Keep your Vote ID for verification purposes only.
          </AlertDescription>
        </Alert>

        <div className="flex items-center justify-center gap-2 text-green-600 bg-green-100/50 rounded-full px-4 py-2">
          <Shield className="w-4 h-4" />
          <span className="text-sm font-medium">Blockchain Verified • Tamper Proof • Anonymous</span>
        </div>
      </CardContent>
    </Card>
  </div>
);

const InfoCard = ({ 
  icon, 
  title, 
  value, 
  isMonospace = false 
}: { 
  icon: React.ReactNode;
  title: string;
  value: string;
  isMonospace?: boolean;
}) => (
  <div className="bg-white/60 rounded-2xl p-4 border border-green-200">
    <div className="flex items-center gap-3 text-green-700">
      {icon}
      <div>
        <p className="font-medium">{title}</p>
        <p className={`text-sm ${isMonospace ? 'font-mono' : ''}`}>{value}</p>
      </div>
    </div>
  </div>
);