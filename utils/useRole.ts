import { useUser } from "@clerk/nextjs";

export default function useRole() {
    const { user } = useUser();
    const role = user?.publicMetadata?.role as string | undefined;

    return role ?? null;
}

export function useIsAdmin() {
    const role = useRole()
    return role === 'admin'
}