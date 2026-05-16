import React from 'react';
import {
  FileText,
  Layers,
  Cpu,
  ShieldAlert,
  Activity,
  ClipboardCheck,
  FileOutput,
  CheckCircle2,
  Check,
} from 'lucide-react';
import { WIZARD_STEPS } from '../../types/project-studio';

interface WizardSidebarProps {
  currentStep: number;
  completedSteps: number[];
  onGoToStep: (step: number) => void;
}

const STEP_ICONS = [
  FileText,
  Layers,
  Cpu,
  ShieldAlert,
  Activity,
  ClipboardCheck,
  FileOutput,
  CheckCircle2,
];

const WizardSidebar: React.FC<WizardSidebarProps> = ({
  currentStep,
  completedSteps,
  onGoToStep,
}) => {
  return (
    <div
      style={{
        width: '220px',
        flexShrink: 0,
        background: '#0a0a0a',
        borderRight: '1px solid rgba(255,255,255,0.06)',
        display: 'flex',
        flexDirection: 'column',
        padding: '24px 0',
        overflowY: 'auto',
      }}
    >
      {/* Logo / Title area */}
      <div
        style={{
          padding: '0 20px 24px',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          marginBottom: '8px',
        }}
      >
        <div
          style={{
            fontSize: '11px',
            fontWeight: 700,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: '#ff6b35',
          }}
        >
          Project Studio
        </div>
        <div
          style={{
            fontSize: '13px',
            color: 'var(--rover-text-secondary)',
            marginTop: '4px',
            fontWeight: 400,
          }}
        >
          New Project Wizard
        </div>
      </div>

      {/* Steps list */}
      <nav style={{ flex: 1, padding: '8px 0' }}>
        {WIZARD_STEPS.map((step, idx) => {
          const Icon = STEP_ICONS[idx];
          const isActive = currentStep === step.id;
          const isCompleted = completedSteps.includes(step.id);
          const isClickable = isActive || isCompleted;

          return (
            <button
              key={step.id}
              onClick={() => isClickable && onGoToStep(step.id)}
              disabled={!isClickable}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                width: '100%',
                padding: '10px 20px',
                border: 'none',
                background: isActive ? 'rgba(255, 107, 53, 0.08)' : 'transparent',
                borderLeft: isActive
                  ? '3px solid #ff6b35'
                  : '3px solid transparent',
                cursor: isClickable ? 'pointer' : 'default',
                transition: 'background 0.15s',
                textAlign: 'left',
                outline: 'none',
                // Hover handled via CSS class approach — we use onMouseEnter/Leave
              }}
              onMouseEnter={(e) => {
                if (isClickable && !isActive) {
                  (e.currentTarget as HTMLButtonElement).style.background =
                    'rgba(255,255,255,0.04)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  (e.currentTarget as HTMLButtonElement).style.background = 'transparent';
                }
              }}
            >
              {/* Circle / checkmark */}
              <div
                style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '50%',
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '11px',
                  fontWeight: 700,
                  background: isCompleted
                    ? 'rgba(48, 209, 88, 0.15)'
                    : isActive
                    ? 'rgba(255, 107, 53, 0.2)'
                    : 'rgba(255,255,255,0.06)',
                  border: isCompleted
                    ? '1.5px solid #30d158'
                    : isActive
                    ? '1.5px solid #ff6b35'
                    : '1.5px solid rgba(255,255,255,0.12)',
                  color: isCompleted
                    ? '#30d158'
                    : isActive
                    ? '#ff6b35'
                    : 'var(--rover-text-tertiary)',
                  transition: 'all 0.2s',
                }}
              >
                {isCompleted ? (
                  <Check size={13} strokeWidth={2.5} />
                ) : (
                  <Icon size={13} strokeWidth={isActive ? 2.5 : 2} />
                )}
              </div>

              {/* Label */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: '12px',
                    fontWeight: isActive ? 600 : 400,
                    color: isCompleted
                      ? '#30d158'
                      : isActive
                      ? 'var(--rover-text)'
                      : 'var(--rover-text-tertiary)',
                    lineHeight: '1.3',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    transition: 'color 0.15s',
                  }}
                >
                  {step.label}
                </div>
                <div
                  style={{
                    fontSize: '10px',
                    color: isCompleted
                      ? 'rgba(48, 209, 88, 0.6)'
                      : isActive
                      ? 'rgba(255, 107, 53, 0.6)'
                      : 'var(--rover-text-tertiary)',
                    marginTop: '1px',
                    transition: 'color 0.15s',
                  }}
                >
                  {isCompleted ? 'Complete' : isActive ? 'In Progress' : 'Pending'}
                </div>
              </div>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export default WizardSidebar;
