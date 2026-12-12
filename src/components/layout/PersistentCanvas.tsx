import { VoidCanvas } from "../../features/void/scene/VoidCanvas";

export function PersistentCanvas() {
  return (
    <div
      className="persistent-canvas"
      data-layer="persistent-canvas"
      aria-hidden="true"
    >
      <VoidCanvas />
    </div>
  );
}
