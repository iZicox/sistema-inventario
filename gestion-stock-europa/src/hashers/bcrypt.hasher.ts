import bcrypt from "bcryptjs";
import type { Hasher } from "../types.ts";

const ROUNDS = 10;

export class BcryptHasher implements Hasher {
	async hash(password: string): Promise<string> {
		// bcrypt ignora todo lo que pase de 72 bytes: mejor rechazarlo que recortarlo sin avisar.
		if (bcrypt.truncates(password)) {
			throw new RangeError("La contraseña supera los 72 bytes que admite bcrypt");
		}
		return await bcrypt.hash(password, ROUNDS);
	}

	async compare(password: string, hash: string): Promise<boolean> {
		return !bcrypt.truncates(password) && (await bcrypt.compare(password, hash));
	}
}
