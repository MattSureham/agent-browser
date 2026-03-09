import React, { useState } from 'react';
import { Sparkles, MousePointer, Eye, MessageSquare, Bot, X, ChevronRight } from 'lucide-react';

interface OnboardingProps {
  onComplete: () => void;
  onSkip: () => void;
}

const STEPS = [
  {
    icon: Bot,
    title: 'Welcome to Agent Browser',
    description: 'Your AI-powered browsing companion. I can see web pages, click buttons, fill forms, and help you accomplish tasks.',
    color: 'blue',
  },
  {
    icon: Eye,
    title: 'Vision-Powered Understanding',
    description: 'When you connect a vision-capable AI (like GPT-4o or llava), I can see screenshots of the page and understand visual elements.',
    color: 'green',
  },
  {
    icon: MousePointer,
    title: 'I Can Interact For You',
    description: 'Just ask me to click buttons, fill forms, scroll, or navigate. I\'ll simulate real mouse and keyboard actions.',
    color: 'purple',
  },
  {
    icon: MessageSquare,
    title: 'Chat or Give Tasks',
    description: 'Use Chat for quick questions, or Tasks for multi-step automation. Watch the Actions tab to see what I\'m doing.',
    color: 'amber',
  },
  {
    icon: Sparkles,
    title: 'Choose Your AI',
    description: 'I work with OpenAI, Anthropic, or local models via Ollama/LM Studio. Your privacy, your choice.',
    color: 'pink',
  },
];

export const Onboarding: React.FC<OnboardingProps> = ({ onComplete, onSkip }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [isVisible, setIsVisible] = useState(true);

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handleComplete = () => {
    localStorage.setItem('agent-browser-onboarding', 'completed');
    setIsVisible(false);
    setTimeout(onComplete, 300);
  };

  const handleSkip = () => {
    localStorage.setItem('agent-browser-onboarding', 'skipped');
    setIsVisible(false);
    setTimeout(onSkip, 300);
  };

  if (!isVisible) return null;

  const step = STEPS[currentStep];
  const Icon = step.icon;
  const colors: Record<string, string> = {
    blue: 'bg-blue-500 text-blue-500 border-blue-500',
    green: 'bg-green-500 text-green-500 border-green-500',
    purple: 'bg-purple-500 text-purple-500 border-purple-500',
    amber: 'bg-amber-500 text-amber-500 border-amber-500',
    pink: 'bg-pink-500 text-pink-500 border-pink-500',
  };
  const colorClass = colors[step.color] || colors.blue;
  const [bgColor, textColor] = colorClass.split(' ');

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 animate-in fade-in duration-300">
      <div className="bg-gray-800 rounded-2xl w-full max-w-lg mx-4 shadow-2xl overflow-hidden">
        {/* Progress bar */}
        <div className="h-1 bg-gray-700">
          <div 
            className={`h-full ${bgColor} transition-all duration-500`}
            style={{ width: `${((currentStep + 1) / STEPS.length) * 100}%` }}
          />
        </div>

        <div className="p-8">
          {/* Close button */}
          <button 
            onClick={handleSkip}
            className="absolute top-4 right-4 p-2 text-gray-400 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>

          {/* Icon */}
          <div className={`w-20 h-20 ${bgColor} bg-opacity-20 rounded-2xl flex items-center justify-center mx-auto mb-6`}>
            <Icon className={textColor} size={40} />
          </div>

          {/* Content */}
          <h2 className="text-2xl font-bold text-center mb-4">{step.title}</h2>
          <p className="text-gray-400 text-center text-lg leading-relaxed mb-8">
            {step.description}
          </p>

          {/* Step indicators */}
          <div className="flex justify-center gap-2 mb-8">
            {STEPS.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentStep(idx)}
                className={`w-2 h-2 rounded-full transition-all ${
                  idx === currentStep ? `w-8 ${bgColor}` : 'bg-gray-600 hover:bg-gray-500'
                }`}
              />
            ))}
          </div>

          {/* Actions */}
          <div className="flex gap-4">
            {currentStep > 0 && (
              <button
                onClick={() => setCurrentStep(currentStep - 1)}
                className="flex-1 py-3 px-4 rounded-xl border border-gray-600 text-gray-300 hover:bg-gray-700 transition-colors"
              >
                Back
              </button>
            )}
            <button
              onClick={handleNext}
              className={`flex-1 py-3 px-4 rounded-xl ${bgColor} text-white font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2`}
            >
              {currentStep === STEPS.length - 1 ? (
                <>Get Started <Sparkles size={18} /></>
              ) : (
                <>Next <ChevronRight size={18} /></>
              )}
            </button>
          </div>

          <button
            onClick={handleSkip}
            className="w-full mt-4 text-sm text-gray-500 hover:text-gray-400 transition-colors"
          >
            Skip tutorial
          </button>
        </div>
      </div>
    </div>
  );
};
