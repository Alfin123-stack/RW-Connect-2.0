export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-3xl animate-fade-in space-y-5">
      <div>
        <div className="skeleton mb-2 h-7 w-48" />
        <div className="skeleton h-4 w-72" />
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="card space-y-3 p-5">
          <div className="skeleton h-5 w-2/3" />
          <div className="skeleton h-4 w-full" />
          <div className="skeleton h-4 w-1/2" />
        </div>
      ))}
    </div>
  );
}
