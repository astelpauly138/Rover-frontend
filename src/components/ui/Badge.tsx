interface BadgeProps {
  label: string;
  color?: string;
}

export function Badge({ label, color }: BadgeProps) {
  return (
    <span
      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium"
      style={{
        backgroundColor: color ? `${color}15` : 'rgba(255, 107, 53, 0.1)',
        color: color || '#ff6b35',
      }}
    >
      {label}
    </span>
  );
}
