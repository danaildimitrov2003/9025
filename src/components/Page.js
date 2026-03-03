import React, { forwardRef } from "react";

const Page = forwardRef(({ children, number, totalPages }, ref) => {
  return (
    <div className="page" ref={ref}>
      <div className="page-content">
        <div className="page-image">{children}</div>
      </div>
    </div>
  );
});

Page.displayName = "Page";

export default Page;
