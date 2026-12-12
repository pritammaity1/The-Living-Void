interface SceneProgressProps {
  activeSceneIndex: number;
}

const scenes = [
  { id: "scene-awakening", label: "Awakening" },
  { id: "scene-discovery", label: "Discovery" },
  { id: "scene-core", label: "The Core" },
  { id: "scene-disturbance", label: "Disturbance" },
  { id: "scene-convergence", label: "Convergence" },
  { id: "scene-stillness", label: "Return to Stillness" },
] as const;

export function SceneProgress({ activeSceneIndex }: SceneProgressProps) {
  return (
    <nav className="scene-progress" aria-label="Experience scene navigation">
      <ol className="scene-progress__list">
        {scenes.map((scene, index) => {
          const isActive = activeSceneIndex === index;

          return (
            <li
              key={scene.id}
              className="scene-progress__item"
              data-active={isActive}
            >
              <a
                href={`#${scene.id}`}
                className="scene-progress__link"
                aria-label={`Go to scene ${index + 1}: ${scene.label}`}
                aria-current={isActive ? "step" : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  if (typeof window !== "undefined") {
                    window.dispatchEvent(
                      new CustomEvent("void:scroll-to", {
                        detail: { id: scene.id },
                      }),
                    );
                  }
                }}
              >
                <span className="scene-progress__number">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <span className="scene-progress__label">{scene.label}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
