// Pide los datos de un usuario y escribe el INSERT por la salida estándar.
import { createInterface } from "node:readline/promises";
import { passwordHasher } from "../src/hashers/password-hasher.ts";

const ROLES = ["admin", "manufacturer", "viewer"];
const terminal = createInterface({ input: process.stdin, output: process.stderr });
const answers = terminal[Symbol.asyncIterator]();

async function ask(question) {
	process.stderr.write(question);
	const { value } = await answers.next();
	return (value ?? "").trim();
}

const email = (await ask("Email: ")).toLowerCase();
const name = await ask("Nombre: ");
const role = await ask(`Rol (${ROLES.join(", ")}): `);
const password = await ask("Contraseña (mínimo 12 caracteres, se verá al escribirla): ");
terminal.close();

if (!email.includes("@") || !name || !ROLES.includes(role) || password.length < 12) {
	process.stderr.write("Datos no válidos: revisa el email, el nombre, el rol y la contraseña.\n");
	process.exit(1);
}

const quote = (value) => `'${value.replaceAll("'", "''")}'`;
const passwordHash = await passwordHasher.hash(password);
process.stdout.write(
	`INSERT INTO users (email, name, role, password_hash) VALUES (${[email, name, role, passwordHash].map(quote).join(", ")});\n`,
);
