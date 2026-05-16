import React from 'react';

interface WizardProgressBarProps {
  currentStep: number;
  totalSteps: number;
  completedSteps: number[];
}

const WizardProgressBar: React.FC<WizardProgressBarProps> = ({
  currentStep,
  totalSteps,
  completedSteps,
}) => {
  const percent = Math.round((completedSteps.length / totalSteps) * 100);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
        padding: '0 24px',
        height: '48px',
        flexShrink: 0,
        borderBottom: '1px solid rgba(255,255,255,0.06)',
      }}
    >
      {/* Track */}
      <div
        style={{
          flex: 1,
          height: '3px',
          borderRadius: '99px',
          background: 'rgba(255,255,255,0.08)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${percent}%`,
            background: '#ff6b35',
            borderRadius: '99px',
            transition: 'width 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
            boxShadow: '0 0 8px rgba(255, 107, 53, 0.5)',
          }}
        />
      </div>

      {/* Label */}
      <span
        style={{
          fontSize: '12px',
          color: 'var(--rover-text-secondary)',
          fontWeight: 500,
          whiteSpace: 'nowrap',
          flexShrink: 0,
        }}
      >
        Step{' '}
        <span style={{ color: '#ff6b35', fontWeight: 700 }}>{currentStep}</span>
        {' '}of {totalSteps}
      </span>
    </div>
  );
};

export default WizardProgressBar;
