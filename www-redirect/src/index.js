// www.stanchionai.com → https://stanchionai.com (301, path and query kept).
export default {
  async fetch(request) {
    const u = new URL(request.url);
    return Response.redirect(`https://stanchionai.com${u.pathname}${u.search}`, 301);
  },
};
