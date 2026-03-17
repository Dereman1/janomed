import { Request, Response, NextFunction } from "express";

export const requireRole = (role: string) => {
  return (req: any, res: Response, next: NextFunction) => {
    const user = req.user;

    if (!user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (user.role !== role) {
      return res.status(403).json({ error: "Forbidden" });
    }

    next();
  };
};