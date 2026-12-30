import type { Tool, ToolName } from "../types";

export const tools: Record<ToolName, Tool> = {
  "linemans-pliers": {
    name: "Lineman’s pliers",
    looks: "Heavy pliers with a wide, square nose, a cutting edge near the joint, and two thick handles.",
    use: "Gripping, twisting and cutting wire. Some people call them “linesman” or “side-cutting” pliers.",
    mistake: "Thinking the rubber grips protect you from a shock. Ordinary grips are only for comfort.",
  },
  "wire-strippers": {
    name: "Wire strippers",
    looks: "Slim pliers with a row of small round notches of different sizes along flat jaws.",
    use: "Removing the plastic coating from the end of a wire without harming the metal inside.",
    mistake: "Using the wrong size notch, which can cut into the metal and weaken the wire.",
  },
  "tape-measure": {
    name: "Tape measure",
    looks: "A small square case with a thin, marked metal strip pulled out of it and a hook on the end.",
    use: "Measuring lengths and heights, such as how far a box should be from the floor.",
    mistake: "Letting the tape snap back at full speed. It can cut your fingers and break the hook.",
  },
  "torpedo-level": {
    name: "Torpedo level",
    looks: "A short bar with tapered ends and small windows, each holding liquid and a bubble between two lines.",
    use: "Checking that something is straight. When the bubble sits between the lines, it is.",
    mistake: "Dropping it or tossing it in a bag. After a hard knock, it may no longer read true.",
  },
  "conduit-bender": {
    name: "Conduit bender",
    looks: "A long pipe handle with a curved metal shoe at the bottom that has a groove and a foot step.",
    use: "Bending metal conduit, the pipe that protects wires, so it can go around corners.",
    mistake: "Grabbing the wrong size. Each bender fits one size of conduit, which is marked on the head.",
  },
};
