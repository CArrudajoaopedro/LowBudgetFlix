import * as artistasController from "./artistas.controller";
import { QueryArtistaSchema, CreateArtistaSchema, UpdateArtistaSchema } from "./artistas.schema";
import { validateParamsSchema, validateQuerySchema, IdSchema } from "../middlewares/validateSchema.middleware";
import { Router } from "express";
import { requireAdmin, requireAuth } from "../middlewares/auth.middleware";
import { uploadImage } from "../middlewares/arquivos.middleware";
import { validateUpload } from "../middlewares/validateSchema.middleware";
import { ArquivoImagemSchema } from "../faixas/faixas.schema";
import { catchURLFoto } from "../middlewares/artistas.middleware";

const router = Router();
router.get("/api/artistas", validateQuerySchema(QueryArtistaSchema), requireAuth, artistasController.getFilteredPaged);
router.get("/api/artistas/:id", validateParamsSchema(IdSchema), requireAuth, artistasController.getById);
router.post("/api/artistas", requireAuth, requireAdmin, uploadImage.single("foto"), catchURLFoto, validateUpload(CreateArtistaSchema, ArquivoImagemSchema, false), artistasController.create);
router.patch("/api/artistas/:id", validateParamsSchema(IdSchema), requireAuth, requireAdmin, uploadImage.single("foto"), catchURLFoto, validateUpload(UpdateArtistaSchema, ArquivoImagemSchema, false), artistasController.update);
router.delete("/api/artistas/:id", validateParamsSchema(IdSchema), requireAuth, requireAdmin, artistasController.remove);
export default router;