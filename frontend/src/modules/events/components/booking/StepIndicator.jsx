import React from 'react';
import { Check, Ticket, User, FileCheck2 } from 'lucide-react';

export function StepIndicator({ currentStep = 1 }) {
  const steps = [
    { number: 1, title: 'Tickets', icon: Ticket },
    { number: 2, title: 'Attendee Details', icon: User },
    { number: 3, title: 'Summary Preview', icon: FileCheck2 }
  ];

  return (
    <div className="w-full max-w-xl mx-auto my-6 px-4">
      <div className="relative flex items-center justify-between">
        {/* Connecting track */}
        <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-0.5 bg-gray-200 z-0">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{
              width: currentStep === 1 ? '0%' : currentStep === 2 ? '50%' : '100%'
            }}
          />
        </div>

        {/* Steps */}
        {steps.map((step) => {
          const isCompleted = currentStep > step.number;
          const isCurrent = currentStep === step.number;
          const Icon = step.icon;

          return (
            <div key={step.number} className="relative z-10 flex flex-col items-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                  isCompleted
                    ? 'bg-primary text-white shadow-sm'
                    : isCurrent
                    ? 'bg-white text-primary ring-4 ring-primary-100 border-2 border-primary shadow-sm'
                    : 'bg-white text-gray-600 border border-gray-200'
                }`}
              >
                {isCompleted ? <Check className="w-5 h-5 stroke-[2.5]" /> : <Icon className="w-4 h-4" />}
              </div>
              <span
                className={`mt-2 text-xs font-semibold whitespace-nowrap ${
                  isCurrent ? 'text-primary' : isCompleted ? 'text-brandText' : 'text-gray-600'
                }`}
              >
                {step.title}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
