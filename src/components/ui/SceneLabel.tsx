interface SceneLabelProps {
  sceneNumber: number;
  title: string;
  status?: string;
  className?: string;
}

export function SceneLabel({
  sceneNumber,
  title,
  status,
  className = "",
}: SceneLabelProps) {
  const formattedNumber = String(sceneNumber).padStart(2, "0");

  const classes = ["scene-label", className].filter(Boolean).join(" ");

  return (
    <div className={classes} data-scene-number={formattedNumber}>
      <p className="scene-label__identity">
        <span className="scene-label__number">{formattedNumber}</span>

        <span className="scene-label__separator" aria-hidden="true">
          /
        </span>

        <span className="scene-label__title">{title}</span>
      </p>

      {status && (
        <p className="scene-label__status">
          <span className="scene-label__status-indicator" aria-hidden="true" />

          <span>FIELD STATUS:</span>

          <span className="scene-label__status-value">{status}</span>
        </p>
      )}
    </div>
  );
}
