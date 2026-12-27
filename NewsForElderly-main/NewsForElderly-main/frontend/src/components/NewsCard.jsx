import { Link } from "react-router-dom";
import ArticleImage from "./ArticleImage";
function NewsCard({ id, image, title, description }) {
  return (
    <article className="news-card">

      <ArticleImage
        articleId={id}
        src={image}
        alt={title}
        className="news-image"
      />

      <h3>{title}</h3>

      <p>{description}</p>

      
<Link to={`/article/${id}`} className="read-more">
  Đọc bài viết
</Link>


    </article>
  );
}

export default NewsCard;