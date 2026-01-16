interface FormContainerProps {
  children: React.ReactNode;
  gradientFrom: string;
  gradientTo: string;
}

export default function FormContainer({
  children,
  gradientFrom,
  gradientTo,
}: FormContainerProps) {
  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 flex flex-col">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className={`absolute -top-40 -right-40 w-96 h-96 ${gradientFrom} rounded-full blur-3xl`}
        />
        <div
          className={`absolute -bottom-40 -left-40 w-96 h-96 ${gradientTo} rounded-full blur-3xl`}
        />
      </div>

      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}

