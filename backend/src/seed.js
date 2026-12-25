// Populates the database with a demo admin, a demo member, one project,
// and a handful of tasks so the app has something to show right after
// setup. Safe to run more than once - it upserts by email and only adds
// tasks if the demo project doesn't have any yet.
require("dotenv").config();
const bcrypt = require("bcryptjs");
const { sequelize, User, Project, ProjectMember, Task } = require("./models");

async function main() {
  await sequelize.authenticate();
  await sequelize.sync();

  const seedPassword = process.env.SEED_PASSWORD;

if (!seedPassword || seedPassword === "CHANGE_ME") {
  throw new Error("SEED_PASSWORD must be configured");
}

const passwordHash = await bcrypt.hash(seedPassword, 10);

  const [admin] = await User.findOrCreate({
    where: { email: "admin@demo.com" },
    defaults: { name: "Asha Admin", email: "admin@demo.com", passwordHash },
  });

  const [member] = await User.findOrCreate({
    where: { email: "member@demo.com" },
    defaults: { name: "Rahul Member", email: "member@demo.com", passwordHash },
  });

  let project = await Project.findOne({ where: { name: "Website Revamp" } });
  if (!project) {
    project = await Project.create({
      name: "Website Revamp",
      description: "Redesign the marketing site and migrate to the new CMS.",
      ownerId: admin.id,
    });
    await ProjectMember.bulkCreate([
      { projectId: project.id, userId: admin.id, role: "ADMIN" },
      { projectId: project.id, userId: member.id, role: "MEMBER" },
    ]);
  }

  const existingTasks = await Task.count({ where: { projectId: project.id } });
  if (existingTasks === 0) {
    const inTwoDays = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);

    await Task.bulkCreate([
      {
        title: "Wireframe the new homepage",
        description: "Low-fidelity wireframes for desktop and mobile.",
        status: "IN_PROGRESS",
        priority: "HIGH",
        dueDate: inTwoDays,
        projectId: project.id,
        assigneeId: member.id,
        createdById: admin.id,
      },
      {
        title: "Set up staging environment",
        status: "TODO",
        priority: "MEDIUM",
        dueDate: null,
        projectId: project.id,
        assigneeId: admin.id,
        createdById: admin.id,
      },
      {
        title: "Migrate blog content",
        status: "TODO",
        priority: "LOW",
        dueDate: yesterday,
        projectId: project.id,
        assigneeId: member.id,
        createdById: admin.id,
      },
    ]);
  }

  console.log("Seed complete.");
  console.log("  Admin login: admin@demo.com");
	console.log("  Member login: member@demo.com");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await sequelize.close();
  });
