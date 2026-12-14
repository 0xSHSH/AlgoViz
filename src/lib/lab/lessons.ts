import { graphs } from "./graph";
import { structures } from "./structures";
import { problems } from "./dp";
export const lessons = { ...graphs, ...structures, ...problems };
export type Lesson = keyof typeof lessons;
export const names = Object.keys(lessons) as Lesson[];
export const idOf = (name: Lesson) =>
  name === "A*" ? "a-star" : name.toLowerCase().replaceAll(" ", "-");
