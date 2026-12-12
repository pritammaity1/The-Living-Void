interface ExperienceFallbackProps {
  reason?: string;
}

export function ExperienceFallback({
  reason = "Your browser could not initialize the interactive 3D environment.",
}: ExperienceFallbackProps) {
  return (
    <main
      className="experience-fallback"
      role="region"
      aria-labelledby="experience-fallback-title"
    >
      <div className="experience-fallback__visual">
        <img
          src="/images/fallback/void-poster.webp"
          alt="An abstract visualization of the Living Void organism"
          className="experience-fallback__image"
        />
      </div>

      <div className="experience-fallback__content">
        <p className="experience-fallback__eyebrow">FIELD STUDY 001</p>

        <h1
          id="experience-fallback-title"
          className="experience-fallback__title"
        >
          THE LIVING VOID
        </h1>

        <p className="experience-fallback__message">
          The interactive environment is currently unavailable. You can still
          explore its visual presentation.
        </p>

        <p className="experience-fallback__reason">{reason}</p>
      </div>
    </main>
  );
}
