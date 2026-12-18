import axios from 'axios';
import { authHttp } from '@/lib/http';
import type { ProjectCategory, ProjectCategoryWrite } from '@/types/content';

function appendForm(body: FormData, input: ProjectCategoryWrite): void {
  if (input.name != null) body.append('name', input.name);
  if (input.slug != null) body.append('slug', input.slug);
  if (input.sort_order != null) body.append('sort_order', String(input.sort_order));
  if (input.coming_soon != null) body.append('coming_soon', String(input.coming_soon));
  if (input.icon != null) body.append('icon', input.icon);
  if (input.clear_image) body.append('clear_image', 'true');
  if (input.image) body.append('image', input.image);
}

export const projectCategoriesService = {
  async listPublic(): Promise<ProjectCategory[]> {
    try {
      const { data } = await authHttp.get<ProjectCategory[]>('/api/v1/user/project-categories');
      return data;
    } catch (error) {
      if (!axios.isAxiosError(error) || error.response?.status !== 404) throw error;
    }
    const { data } = await authHttp.get<ProjectCategory[]>('/api/v1/project-categories');
    return data;
  },
  async listAdmin(): Promise<ProjectCategory[]> {
    const { data } = await authHttp.get<ProjectCategory[]>('/api/v1/project-categories/admin');
    return data;
  },
  async create(input: ProjectCategoryWrite): Promise<ProjectCategory> {
    const body = new FormData();
    appendForm(body, input);
    const { data } = await authHttp.post<ProjectCategory>(
      '/api/v1/project-categories/admin',
      body,
    );
    return data;
  },
  async update(categoryId: string, input: ProjectCategoryWrite): Promise<ProjectCategory> {
    const body = new FormData();
    appendForm(body, input);
    const { data } = await authHttp.patch<ProjectCategory>(
      `/api/v1/project-categories/admin/${categoryId}`,
      body,
    );
    return data;
  },
  async remove(categoryId: string): Promise<void> {
    await authHttp.delete(`/api/v1/project-categories/admin/${categoryId}`);
  },
};
