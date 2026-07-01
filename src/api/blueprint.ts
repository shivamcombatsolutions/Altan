import axiosInstance, { endpoints } from "../utils/axios";

export type BlueprintPlacementPayload = {
  side: "front" | "back" | "left" | "right" | "top";
  type: "inlet" | "outlet" | "manhole";
  horizontal_offset: number;
  vertical_offset: number;
  top_depth_offset: number;
};

export async function updateModelBlueprint(
  projectId: string,
  payload: { data: BlueprintPlacementPayload[] },
) {
  const response = await axiosInstance.patch(
    endpoints.blueprint.model(projectId),
    payload,
  );
  return response.data;
}
