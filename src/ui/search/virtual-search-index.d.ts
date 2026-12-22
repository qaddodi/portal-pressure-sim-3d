declare module 'virtual:search-index' {
  const index: import('./rank.ts').SlideIndex;
  export default index;
}
