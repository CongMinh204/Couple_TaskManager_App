/**
 * A time that runs. The digits of Be Vietnam Pro are not equally wide (a 1 has not much more than half the width of a
 * 4) and the font has no tabular ones, so as plain text the time, and any box around it, changes its width every
 * second. Here each digit stands in a cell of the width of a 4, the widest one.
 */
export function Digits({ children }: { children: string }) {
  return (
    <span className="whitespace-nowrap">
      {[...children].map((char, i) =>
        /\d/.test(char) ? (
          <span key={i} className="inline-block text-center before:invisible before:block before:h-0 before:content-['4']">
            {char}
          </span>
        ) : (
          char
        ),
      )}
    </span>
  );
}
