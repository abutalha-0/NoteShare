import type { ReactNode } from 'react';

interface FeaturePageProps {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}

export function FeaturePage({ eyebrow, title, description, children }: FeaturePageProps) {
  return (
    <div>
      <span className="section-kicker">{eyebrow}</span>
      <h1 className="page-heading">{title}</h1>
      <p className="page-intro">{description}</p>
      {children}
    </div>
  );
}
