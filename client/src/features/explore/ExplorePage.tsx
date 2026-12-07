import { FeaturePage } from '../../shared/ui/FeaturePage';

export function ExplorePage() {
  return (
    <FeaturePage eyebrow="THE STUDY LIBRARY" title="Find your next useful note." description="Browse notes shared by your classmates, organized by subject and department.">
      <div className="empty-panel">
        <span className="eyebrow">NOTES FROM YOUR COMMUNITY</span>
        <h2>Your library starts here.</h2>
        <p>Discover course material shared by your classmates.</p>
      </div>
    </FeaturePage>
  );
}
