import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { CatalogPhoto } from "./CatalogPhoto";
import { PlaceImagesTab } from "@/routes/places/components/PlaceImagesTab";
it("shows a fallback for a failed URL and recovers when the selected photo URL changes",()=>{
 const {rerender}=render(<CatalogPhoto src="https://example.test/broken.jpg" name="Địa điểm"/>);
 fireEvent.error(screen.getByRole("img",{name:"Địa điểm"}));
 expect(screen.getByText("Không tải được ảnh từ nguồn bên ngoài")).toBeInTheDocument();
 rerender(<CatalogPhoto src="https://example.test/next.jpg" name="Địa điểm"/>);
 expect(screen.getByRole("img",{name:"Địa điểm"})).toHaveAttribute("src","https://example.test/next.jpg");
});
it("opens a larger photo with source credits and returns focus to the opener",async()=>{
 const user=userEvent.setup();render(<CatalogPhoto src="https://example.test/photo.jpg" name="Địa điểm" credit={{source:"Nguồn ảnh",sourceUrl:"https://example.test/source"}}/>);
 const opener=screen.getByRole("button",{name:"Xem ảnh lớn Địa điểm"});await user.click(opener);
 expect(screen.getByRole("dialog",{name:"Địa điểm"})).toBeInTheDocument();
 expect(screen.getByRole("link",{name:"Nguồn ảnh"})).toHaveAttribute("href","https://example.test/source");
 await user.keyboard("{Escape}");expect(screen.queryByRole("dialog")).not.toBeInTheDocument();await waitFor(() => expect(opener).toHaveFocus());
});
it("retains the empty gallery state for newly created places without photos",()=>{
 render(<PlaceImagesTab placeName="Địa điểm mới" images={[]}/>);
 expect(screen.getByText("Chưa có hình ảnh")).toBeInTheDocument();
});

it("tries the original Commons photo before showing a broken-image fallback",()=>{
 render(<CatalogPhoto src="https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a2/Rex_Hotel.jpg/960px-Rex_Hotel.jpg" name="Rex"/>);
 fireEvent.error(screen.getByRole("img",{name:"Rex"}));
 expect(screen.getByRole("img",{name:"Rex"})).toHaveAttribute("src","https://upload.wikimedia.org/wikipedia/commons/a/a2/Rex_Hotel.jpg");
 fireEvent.error(screen.getByRole("img",{name:"Rex"}));
 expect(screen.getByText("Không tải được ảnh từ nguồn bên ngoài")).toBeInTheDocument();
});
