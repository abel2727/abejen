import { Roles } from '@/types/globals'
import { auth, clerkClient } from '@clerk/nextjs/server'

export const checkRole = async (role: Roles) => {
  const { userId } = await auth()
  if (!userId) return false
  const client = await clerkClient()
  const user = await client.users.getUser(userId!)
  return user.publicMetadata?.role === role
}

export const isAdmin = async () => {
  return await checkRole('admin')
}

export const getAdminInfo = async () => {
  const { userId } = await auth()
  if (!userId) throw new Error("Unauthorized")
  return {
    isAdmin: await isAdmin(),
    userId: userId
  }
}

export const checkRoleForUser = async (userId: string, role: Roles) => {
  const client = await clerkClient()

  const users = await client.users.getUserList({
    limit: 1,
    orderBy: '-created_at',
    userId: [userId]
  })

  return users.data.find((user) => user.id === userId)?.publicMetadata?.role === role
}