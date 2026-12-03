// What is left of the colour key's old component (it drew the key under the figure; LensKey now draws it, from legendFor).
// This file stays for two things the menu still gets from it: the key's stylesheet (legend.css, whose .lg-* rules LensKey wears;
// it loads here so the cascade keeps its order) and `useLook`, the glided look.
import { useLookId as useLook } from '../../looks/use-look.ts';
import './legend.css';

export { useLook };
