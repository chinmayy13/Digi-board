"use client";
import { socket } from "@/common/lib/socket";
import Hint from "@/common/components/ui/tooltip";
import { useRoom } from "@/common/recoil/rooms";

const MAX_SHOWN = 4;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "?";

/** Avatars of everyone in the room (you first). */
const UserList = () => {
  const { users } = useRoom();

  const entries = [...users.entries()].sort(([a], [b]) =>
    a === socket.id ? -1 : b === socket.id ? 1 : 0,
  );
  const shown = entries.slice(0, MAX_SHOWN);
  const hidden = entries.slice(MAX_SHOWN);

  return (
    <div className="flex items-center -space-x-2">
      {shown.map(([id, user]) => {
        const me = id === socket.id;
        return (
          <Hint key={id} label={me ? `${user.name} (you)` : user.name}>
            <span
              className="flex h-8 w-8 select-none items-center justify-center rounded-full border-2 border-toolbar text-xs font-semibold text-white"
              style={{ backgroundColor: user.color }}
            >
              {initials(user.name)}
            </span>
          </Hint>
        );
      })}
      {hidden.length > 0 && (
        <Hint label={hidden.map(([, u]) => u.name).join(", ")}>
          <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-toolbar bg-muted text-xs font-semibold text-muted-foreground">
            +{hidden.length}
          </span>
        </Hint>
      )}
    </div>
  );
};

export default UserList;
