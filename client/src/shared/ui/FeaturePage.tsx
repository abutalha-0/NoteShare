import type { ReactNode } from 'react';

interface FeaturePageProps {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}

export function FeaturePage({ eyebrow, title, description, children }: FeaturePageProps) {
  return (
    <div className="feature-page">
      <div className="feature-heading">
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children}
    </div>
  );
}
