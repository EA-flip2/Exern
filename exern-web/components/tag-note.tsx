import { EnquireButton } from "@/components/enquire";
import { CustomiseIcon } from "@/components/icons";

export function NoteCard({
  text,
  button,
  interest,
}: {
  text: string;
  button: string;
  interest: string;
}) {
  return (
    <aside className="note-card">
      <span className="note-icon" aria-hidden="true">
        <CustomiseIcon />
      </span>
      <h2>Make It Yours</h2>
      <p>{text}</p>
      <EnquireButton interest={interest} className="btn btn-primary">
        {button}
      </EnquireButton>
    </aside>
  );
}
