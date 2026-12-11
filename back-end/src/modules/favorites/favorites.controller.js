import { favoritesService } from "./favorites.service.js";
import { sendSuccess } from "../../shared/utils/response.js";

export const favoritesController = {
  async listMe(req, res) {
    const data = await favoritesService.listMyFavorites(req.user.id);
    return sendSuccess(res, {
      message: "Favorite doctors retrieved",
      data,
    });
  },

  async add(req, res) {
    const data = await favoritesService.addFavorite(
      req.user.id,
      req.validated.params.doctorId,
    );
    return sendSuccess(res, {
      statusCode: 201,
      message: "Doctor added to favorites",
      data,
    });
  },

  async remove(req, res) {
    const data = await favoritesService.removeFavorite(
      req.user.id,
      req.validated.params.doctorId,
    );
    return sendSuccess(res, {
      message: "Doctor removed from favorites",
      data,
    });
  },
};
