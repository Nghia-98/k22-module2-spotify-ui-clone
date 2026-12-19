const render = () => {
  // Mobile canh giữa, từ md trở lên canh trái
  return `
    <div class="text-center md:text-left">
      <h1 class="page-title">Page not found</h1>
      <p class="section__message">We can't find the page you are looking for.</p>
      <a class="btn btn--light" href="/">Back to home</a>
    </div>`;
};

export default { render };
