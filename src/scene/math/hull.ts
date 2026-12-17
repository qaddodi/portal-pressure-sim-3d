// The quickhull of three's examples/jsm/math/ConvexHull.js (Mark Lundin's, after Catto's), step for step, on the plain Vector3: the same faces in the same order (tests/worker-math.test.ts).
// Only what the skins use is here: `new ConvexHull().setFromPoints(points)`, then `faces`, each face's `edge` ring, an edge's `head().point` and `next`.
import { Vector3 } from './plain3.ts';

const VISIBLE = 0, DELETED = 1;
const closestPoint = new Vector3(), lineDelta = new Vector3(), startP = new Vector3(), startEnd = new Vector3();
const planeNormal = new Vector3(), planeA = new Vector3(), triV0 = new Vector3();

class VertexNode {
  point: Vector3;
  prev: VertexNode | null = null;
  next: VertexNode | null = null;
  face: Face | null = null;
  constructor(point: Vector3) { this.point = point; }
}

class VertexList {
  head: VertexNode | null = null;
  tail: VertexNode | null = null;
  first(): VertexNode | null { return this.head; }
  clear(): this { this.head = this.tail = null; return this; }
  insertBefore(target: VertexNode, vertex: VertexNode): this {
    vertex.prev = target.prev; vertex.next = target;
    if (vertex.prev === null) this.head = vertex; else vertex.prev.next = vertex;
    target.prev = vertex;
    return this;
  }
  append(vertex: VertexNode): this {
    if (this.head === null) this.head = vertex; else this.tail!.next = vertex;
    vertex.prev = this.tail; vertex.next = null; this.tail = vertex;
    return this;
  }
  appendChain(vertex: VertexNode): this {
    if (this.head === null) this.head = vertex; else this.tail!.next = vertex;
    vertex.prev = this.tail;
    while (vertex.next !== null) vertex = vertex.next;
    this.tail = vertex;
    return this;
  }
  remove(vertex: VertexNode): this {
    if (vertex.prev === null) this.head = vertex.next; else vertex.prev.next = vertex.next;
    if (vertex.next === null) this.tail = vertex.prev; else vertex.next.prev = vertex.prev;
    return this;
  }
  removeSubList(a: VertexNode, b: VertexNode): this {
    if (a.prev === null) this.head = b.next; else a.prev.next = b.next;
    if (b.next === null) this.tail = a.prev; else b.next.prev = a.prev;
    return this;
  }
  isEmpty(): boolean { return this.head === null; }
}

class HalfEdge {
  vertex: VertexNode;
  face: Face;
  prev!: HalfEdge;
  next!: HalfEdge;
  twin!: HalfEdge;
  constructor(vertex: VertexNode, face: Face) { this.vertex = vertex; this.face = face; }
  head(): VertexNode { return this.vertex; }
  tail(): VertexNode { return this.prev.vertex; }
  setTwin(edge: HalfEdge): this { this.twin = edge; edge.twin = this; return this; }
}

class Face {
  normal = new Vector3();
  midpoint = new Vector3();
  constant = 0;
  outside: VertexNode | null = null;
  mark = VISIBLE;
  edge!: HalfEdge;
  static create(a: VertexNode, b: VertexNode, c: VertexNode): Face {
    const face = new Face(), e0 = new HalfEdge(a, face), e1 = new HalfEdge(b, face), e2 = new HalfEdge(c, face);
    e0.next = e2.prev = e1; e1.next = e0.prev = e2; e2.next = e1.prev = e0;
    face.edge = e0;
    return face.compute();
  }
  getEdge(i: number): HalfEdge {
    let edge = this.edge;
    while (i > 0) { edge = edge.next; i--; }
    while (i < 0) { edge = edge.prev; i++; }
    return edge;
  }
  compute(): this {
    const a = this.edge.tail().point, b = this.edge.head().point, c = this.edge.next.head().point;
    // (three's Triangle: the normal, the midpoint)
    this.normal.subVectors(c, b); triV0.subVectors(a, b); this.normal.cross(triV0);
    const lengthSq = this.normal.lengthSq();
    if (lengthSq > 0) this.normal.multiplyScalar(1 / Math.sqrt(lengthSq)); else this.normal.set(0, 0, 0);
    this.midpoint.addVectors(a, b).add(c).multiplyScalar(1 / 3);
    this.constant = this.normal.dot(this.midpoint);
    return this;
  }
  distanceToPoint(point: Vector3): number { return this.normal.dot(point) - this.constant; }
}

const component = (v: Vector3, i: number): number => (i === 0 ? v.x : i === 1 ? v.y : v.z);
const setComponent = (v: Vector3, i: number, value: number): void => { if (i === 0) v.x = value; else if (i === 1) v.y = value; else v.z = value; };

export class ConvexHull {
  tolerance = -1;
  faces: Face[] = [];
  newFaces: Face[] = [];
  assigned = new VertexList();
  unassigned = new VertexList();
  vertices: VertexNode[] = [];

  setFromPoints(points: readonly Vector3[]): this {
    if (points.length >= 4) {
      this.faces = []; this.vertices = [];
      for (const p of points) this.vertices.push(new VertexNode(p));
      this.compute();
    }
    return this;
  }
  private addVertexToFace(vertex: VertexNode, face: Face): void {
    vertex.face = face;
    if (face.outside === null) this.assigned.append(vertex); else this.assigned.insertBefore(face.outside, vertex);
    face.outside = vertex;
  }
  private removeVertexFromFace(vertex: VertexNode, face: Face): void {
    if (vertex === face.outside) face.outside = vertex.next !== null && vertex.next.face === face ? vertex.next : null;
    this.assigned.remove(vertex);
  }
  private removeAllVerticesFromFace(face: Face): VertexNode | undefined {
    if (face.outside === null) return undefined;
    const start = face.outside;
    let end = face.outside;
    while (end.next !== null && end.next.face === face) end = end.next;
    this.assigned.removeSubList(start, end);
    start.prev = end.next = null;
    face.outside = null;
    return start;
  }
  private deleteFaceVertices(face: Face): void {
    const faceVertices = this.removeAllVerticesFromFace(face);
    if (faceVertices !== undefined) this.unassigned.appendChain(faceVertices);
  }
  private resolveUnassignedPoints(newFaces: Face[]): void {
    if (this.unassigned.isEmpty()) return;
    let vertex: VertexNode | null = this.unassigned.first();
    do {
      const nextVertex: VertexNode | null = vertex!.next;
      let maxDistance = this.tolerance, maxFace: Face | null = null;
      for (const face of newFaces) {
        if (face.mark === VISIBLE) {
          const distance = face.distanceToPoint(vertex!.point);
          if (distance > maxDistance) { maxDistance = distance; maxFace = face; }
          if (maxDistance > 1000 * this.tolerance) break;
        }
      }
      if (maxFace !== null) this.addVertexToFace(vertex!, maxFace);
      vertex = nextVertex;
    } while (vertex !== null);
  }
  private computeExtremes(): { min: VertexNode[]; max: VertexNode[] } {
    const min = new Vector3(), max = new Vector3(), minVertices: VertexNode[] = [], maxVertices: VertexNode[] = [];
    for (let i = 0; i < 3; i++) minVertices[i] = maxVertices[i] = this.vertices[0]!;
    min.copy(this.vertices[0]!.point); max.copy(this.vertices[0]!.point);
    for (const vertex of this.vertices) {
      const point = vertex.point;
      for (let j = 0; j < 3; j++) if (component(point, j) < component(min, j)) { setComponent(min, j, component(point, j)); minVertices[j] = vertex; }
      for (let j = 0; j < 3; j++) if (component(point, j) > component(max, j)) { setComponent(max, j, component(point, j)); maxVertices[j] = vertex; }
    }
    this.tolerance = 3 * Number.EPSILON * (Math.max(Math.abs(min.x), Math.abs(max.x)) + Math.max(Math.abs(min.y), Math.abs(max.y)) + Math.max(Math.abs(min.z), Math.abs(max.z)));
    return { min: minVertices, max: maxVertices };
  }
  private computeInitialHull(): void {
    const vertices = this.vertices, { min, max } = this.computeExtremes();
    let maxDistance = 0, index = 0;
    for (let i = 0; i < 3; i++) {
      const distance = component(max[i]!.point, i) - component(min[i]!.point, i);
      if (distance > maxDistance) { maxDistance = distance; index = i; }
    }
    const v0 = min[index]!, v1 = max[index]!;
    let v2!: VertexNode, v3!: VertexNode;
    maxDistance = 0;
    // (three's Line3.closestPointToPoint, clamped, from v0 to v1)
    for (const vertex of vertices) {
      if (vertex !== v0 && vertex !== v1) {
        startP.subVectors(vertex.point, v0.point); startEnd.subVectors(v1.point, v0.point);
        const startEnd2 = startEnd.dot(startEnd);
        let t = 0;
        if (startEnd2 !== 0) t = Math.max(0, Math.min(1, startEnd.dot(startP) / startEnd2));
        closestPoint.copy(lineDelta.subVectors(v1.point, v0.point).multiplyScalar(t).add(v0.point));
        const distance = closestPoint.distanceToSquared(vertex.point);
        if (distance > maxDistance) { maxDistance = distance; v2 = vertex; }
      }
    }
    maxDistance = -1;
    // (three's Plane.setFromCoplanarPoints(v0, v1, v2) and distanceToPoint)
    planeNormal.subVectors(v2.point, v1.point).cross(planeA.subVectors(v0.point, v1.point)).normalize();
    const planeConstant = -v0.point.dot(planeNormal), planeDistance = (p: Vector3): number => planeNormal.dot(p) + planeConstant;
    for (const vertex of vertices) {
      if (vertex !== v0 && vertex !== v1 && vertex !== v2) {
        const distance = Math.abs(planeDistance(vertex.point));
        if (distance > maxDistance) { maxDistance = distance; v3 = vertex; }
      }
    }
    const faces: Face[] = [];
    if (planeDistance(v3.point) < 0) {
      faces.push(Face.create(v0, v1, v2), Face.create(v3, v1, v0), Face.create(v3, v2, v1), Face.create(v3, v0, v2));
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3;
        faces[i + 1]!.getEdge(2).setTwin(faces[0]!.getEdge(j));
        faces[i + 1]!.getEdge(1).setTwin(faces[j + 1]!.getEdge(0));
      }
    } else {
      faces.push(Face.create(v0, v2, v1), Face.create(v3, v0, v1), Face.create(v3, v1, v2), Face.create(v3, v2, v0));
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3;
        faces[i + 1]!.getEdge(2).setTwin(faces[0]!.getEdge((3 - i) % 3));
        faces[i + 1]!.getEdge(0).setTwin(faces[j + 1]!.getEdge(1));
      }
    }
    for (let i = 0; i < 4; i++) this.faces.push(faces[i]!);
    for (const vertex of vertices) {
      if (vertex !== v0 && vertex !== v1 && vertex !== v2 && vertex !== v3) {
        maxDistance = this.tolerance;
        let maxFace: Face | null = null;
        for (let j = 0; j < 4; j++) {
          const distance = this.faces[j]!.distanceToPoint(vertex.point);
          if (distance > maxDistance) { maxDistance = distance; maxFace = this.faces[j]!; }
        }
        if (maxFace !== null) this.addVertexToFace(vertex, maxFace);
      }
    }
  }
  private nextVertexToAdd(): VertexNode | undefined {
    if (this.assigned.isEmpty()) return undefined;
    let eyeVertex: VertexNode | undefined, maxDistance = 0;
    const eyeFace = this.assigned.first()!.face!;
    let vertex: VertexNode | null = eyeFace.outside;
    do {
      const distance = eyeFace.distanceToPoint(vertex!.point);
      if (distance > maxDistance) { maxDistance = distance; eyeVertex = vertex!; }
      vertex = vertex!.next;
    } while (vertex !== null && vertex.face === eyeFace);
    return eyeVertex;
  }
  private computeHorizon(eyePoint: Vector3, crossEdge: HalfEdge | null, face: Face, horizon: HalfEdge[]): void {
    this.deleteFaceVertices(face);
    face.mark = DELETED;
    let edge: HalfEdge;
    if (crossEdge === null) edge = crossEdge = face.getEdge(0); else edge = crossEdge.next;
    do {
      const twinEdge = edge.twin, oppositeFace = twinEdge.face;
      if (oppositeFace.mark === VISIBLE) {
        if (oppositeFace.distanceToPoint(eyePoint) > this.tolerance) this.computeHorizon(eyePoint, twinEdge, oppositeFace, horizon);
        else horizon.push(edge);
      }
      edge = edge.next;
    } while (edge !== crossEdge);
  }
  private addAdjoiningFace(eyeVertex: VertexNode, horizonEdge: HalfEdge): HalfEdge {
    const face = Face.create(eyeVertex, horizonEdge.tail(), horizonEdge.head());
    this.faces.push(face);
    face.getEdge(-1).setTwin(horizonEdge.twin);
    return face.getEdge(0);
  }
  private addNewFaces(eyeVertex: VertexNode, horizon: HalfEdge[]): void {
    this.newFaces = [];
    let firstSideEdge: HalfEdge | null = null, previousSideEdge: HalfEdge | null = null;
    for (const horizonEdge of horizon) {
      const sideEdge = this.addAdjoiningFace(eyeVertex, horizonEdge);
      if (firstSideEdge === null) firstSideEdge = sideEdge; else sideEdge.next.setTwin(previousSideEdge!);
      this.newFaces.push(sideEdge.face);
      previousSideEdge = sideEdge;
    }
    firstSideEdge!.next.setTwin(previousSideEdge!);
  }
  private addVertexToHull(eyeVertex: VertexNode): void {
    const horizon: HalfEdge[] = [];
    this.unassigned.clear();
    this.removeVertexFromFace(eyeVertex, eyeVertex.face!);
    this.computeHorizon(eyeVertex.point, null, eyeVertex.face!, horizon);
    this.addNewFaces(eyeVertex, horizon);
    this.resolveUnassignedPoints(this.newFaces);
  }
  private compute(): void {
    this.computeInitialHull();
    let vertex: VertexNode | undefined;
    while ((vertex = this.nextVertexToAdd()) !== undefined) this.addVertexToHull(vertex);
    this.faces = this.faces.filter((f) => f.mark === VISIBLE);
    this.assigned.clear(); this.unassigned.clear(); this.newFaces = [];
  }
}
