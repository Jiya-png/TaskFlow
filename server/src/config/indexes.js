import { User } from '../modules/users/user.model.js';
import { Session } from '../modules/auth/session.model.js';
import { Project } from '../modules/projects/project.model.js';
import { Task } from '../modules/tasks/task.model.js';
export async function syncIndexes() {
  for (const model of [User, Session, Project, Task]) await model.createIndexes();
}
