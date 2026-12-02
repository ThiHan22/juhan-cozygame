// Run from the game root. See docs/CHARACTER_DESIGN.md for the build command.
#import <Foundation/Foundation.h>
#import <ImageIO/ImageIO.h>
#import <CoreGraphics/CoreGraphics.h>

typedef struct { uint8_t r,g,b,a; } Pixel;
typedef struct { int x,y,w,h; } Crop;
typedef struct { const char *name; Crop crop; } NamedCrop;
typedef struct { Pixel *pixels; size_t width,height; } Raster;

static Raster load(NSString *path) {
  NSURL *url=[NSURL fileURLWithPath:path];
  CGImageSourceRef source=CGImageSourceCreateWithURL((__bridge CFURLRef)url,NULL);
  CGImageRef image=source?CGImageSourceCreateImageAtIndex(source,0,NULL):NULL;
  if(source) CFRelease(source);
  if(!image) { fprintf(stderr,"Could not load %s\n",path.UTF8String); exit(1); }
  Raster raster={NULL,CGImageGetWidth(image),CGImageGetHeight(image)};
  raster.pixels=calloc(raster.width*raster.height,sizeof(Pixel));
  CGColorSpaceRef color=CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
  CGContextRef ctx=CGBitmapContextCreate(raster.pixels,raster.width,raster.height,8,raster.width*4,color,
    kCGImageAlphaPremultipliedLast|kCGBitmapByteOrder32Big);
  CGContextDrawImage(ctx,CGRectMake(0,0,raster.width,raster.height),image);
  CGContextRelease(ctx);
  CGColorSpaceRelease(color);
  CGImageRelease(image);
  return raster;
}

static bool backdrop(Pixel p, Pixel sample, bool standing, int y, int feet) {
  // The paper is warmer than Juju's blouse and lighter than the outlined figures.
  bool paper=p.r>=245 && p.g>=232 && p.b>=211 && p.r-p.g>=5 && p.r-p.g<=25 && p.g-p.b>=5;
  int distance=abs(p.r-sample.r)+abs(p.g-sample.g)+abs(p.b-sample.b);
  bool groundShadow=standing && y>feet-29 && p.r>=188 && p.g>=163 && p.b>=130 &&
    p.r-p.g<39 && p.g-p.b<42;
  return paper || distance<26 || groundShadow;
}

static void extract(Raster source,Crop crop,NSString *relative,int size,int headCenter,int anchorY,bool standing) {
  int w=crop.w,h=crop.h;
  size_t length=(size_t)w*h;
  Pixel *pixels=calloc(length,sizeof(*pixels));
  uint8_t *visited=calloc(length,1);
  uint8_t *keep=calloc(length,1);
  int *queue=malloc(length*sizeof(*queue));
  int *largest=malloc(length*sizeof(*largest));
  int largestCount=0;
  for(int y=0;y<h;y++)
    memcpy(&pixels[y*w],&source.pixels[(crop.y+y)*source.width+crop.x],w*sizeof(Pixel));
  Pixel paper=pixels[0];
  // Cropped portrait shoulders are open at the bottom. Seal the cut once across
  // the outline so the flood fill leaves the cream blouse inside the silhouette.
  if(size==256 && anchorY<0) {
    int left=w,right=0;
    for(int x=0;x<w;x++) {
      Pixel p=pixels[(h-1)*w+x];
      if(p.r<176&&p.g<145&&p.b<130) { left=MIN(left,x);right=MAX(right,x); }
    }
    if(right-left>24) {
      for(int x=left+1;x<right;x++) {
        Pixel p=pixels[(h-1)*w+x];
        if(backdrop(p,paper,false,0,0)) pixels[(h-1)*w+x]=(Pixel){216,204,186,255};
      }
    }
  }
  int read=0,write=0;
  for(int y=0;y<h;y++) for(int x=0;x<w;x++) {
    int index=y*w+x;
    if((x==0||x==w-1||y==0||y==h-1) && backdrop(pixels[index],paper,standing,y,anchorY)) {
      visited[index]=1;
      queue[write++]=index;
    }
  }
  while(read<write) {
    int from=queue[read++],x=from%w,y=from/w;
    for(int dy=-1;dy<=1;dy++) for(int dx=-1;dx<=1;dx++) {
      int nx=x+dx,ny=y+dy;
      if(nx<0||nx>=w||ny<0||ny>=h) continue;
      int index=ny*w+nx;
      if(visited[index]||!backdrop(pixels[index],paper,standing,ny,anchorY)) continue;
      visited[index]=1;
      queue[write++]=index;
    }
  }
  for(int start=0;start<w*h;start++) {
    if(visited[start]) continue;
    read=0; write=0;
    visited[start]=1;
    queue[write++]=start;
    while(read<write) {
      int from=queue[read++],x=from%w,y=from/w;
      for(int dy=-1;dy<=1;dy++) for(int dx=-1;dx<=1;dx++) {
        int nx=x+dx,ny=y+dy;
        if(nx<0||nx>=w||ny<0||ny>=h) continue;
        int index=ny*w+nx;
        if(visited[index]) continue;
        visited[index]=1;
        queue[write++]=index;
      }
    }
    if(write>largestCount) { largestCount=write; memcpy(largest,queue,write*sizeof(int)); }
  }
  if(largestCount<500) { fprintf(stderr,"Empty crop for %s\n",relative.UTF8String); exit(1); }
  int left=w,right=0,top=h,bottom=0;
  for(int i=0;i<largestCount;i++) {
    int index=largest[i],x=index%w,y=index/w;
    keep[index]=1;
    left=MIN(left,x);right=MAX(right,x);top=MIN(top,y);bottom=MAX(bottom,y);
  }
  int shiftX=(size/2)-(headCenter>=0?headCenter:(left+right)/2);
  int shiftY=anchorY>=0?size*7/8-anchorY:(size-(bottom-top+1))/2-top;
  Pixel *out=calloc(size*size,sizeof(*out));
  for(int y=top;y<=bottom;y++) for(int x=left;x<=right;x++) {
    int index=y*w+x,ox=x+shiftX,oy=y+shiftY;
    if(keep[index]&&ox>=0&&ox<size&&oy>=0&&oy<size) {
      Pixel pixel=pixels[index];
      if(x>0&&x<w-1&&y>0&&y<h-1&&(!keep[index-1]||!keep[index+1]||!keep[index-w]||!keep[index+w])) {
        // Remove the cream fringe on antialiased contour pixels.
        double coverage=(paper.r-pixel.r+paper.g-pixel.g+paper.b-pixel.b)/260.0;
        if(coverage>.15&&coverage<1) {
          pixel.r=(uint8_t)MAX(0,pixel.r-paper.r*(1-coverage));
          pixel.g=(uint8_t)MAX(0,pixel.g-paper.g*(1-coverage));
          pixel.b=(uint8_t)MAX(0,pixel.b-paper.b*(1-coverage));
          pixel.a=(uint8_t)round(255*coverage);
        }
      }
      out[oy*size+ox]=pixel;
    }
  }
  NSString *path=[@"assets/characters" stringByAppendingPathComponent:relative];
  [NSFileManager.defaultManager createDirectoryAtPath:path.stringByDeletingLastPathComponent
    withIntermediateDirectories:YES attributes:nil error:nil];
  CGColorSpaceRef color=CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
  CGContextRef ctx=CGBitmapContextCreate(out,size,size,8,size*4,color,
    kCGImageAlphaPremultipliedLast|kCGBitmapByteOrder32Big);
  CGImageRef image=CGBitmapContextCreateImage(ctx);
  CGImageDestinationRef destination=CGImageDestinationCreateWithURL((__bridge CFURLRef)[NSURL fileURLWithPath:path],
    CFSTR("public.png"),1,NULL);
  CGImageDestinationAddImage(destination,image,NULL);
  if(!CGImageDestinationFinalize(destination)) exit(1);
  CFRelease(destination); CGImageRelease(image); CGContextRelease(ctx); CGColorSpaceRelease(color);
  free(out); free(largest); free(queue); free(keep); free(visited); free(pixels);
}

int main(void) {
  @autoreleasepool {
    Raster source=load(@"assets/references/characters/01-original-character-design.png");
    const char *names[]={"neutral","happy","laughing","excited","surprised","thinking","worried","sad","embarrassed","tired","angry","in-love"};
    const Crop boys[]={
      {393,162,143,132},{561,162,145,132},{735,162,142,132},{913,163,140,131},{1086,161,142,133},{1246,162,151,132},
      {391,381,145,159},{556,384,149,156},{726,381,145,159},{906,386,140,154},{1082,382,144,158},{1261,382,148,158},
    };
    const Crop girls[]={
      {374,648,189,153},{561,640,176,161},{734,649,175,152},{905,647,174,154},{1080,652,164,149},{1241,645,170,156},
      {379,867,182,147},{564,864,174,150},{730,862,180,152},{911,867,175,147},{1084,878,167,136},{1252,867,179,147},
    };
    for(int i=0;i<12;i++) for(int girl=0;girl<=1;girl++) {
      NSString *file=[NSString stringWithFormat:@"%s/emotions/%s.png",girl?"juju":"thihan",names[i]];
      extract(source,girl?girls[i]:boys[i],file,256,-1,-1,false);
    }
    // The sheet repeats Thihan's front knot in the rear turnaround. Paint the cloth
    // continuously across it using pixels from the same back of the shirt and longyi.
    for(int y=426;y<=447;y++) for(int x=242;x<=277;x++) {
      const double dx=(x-258)/16.0,dy=(y-436)/10.6;
      if(dx*dx+dy*dy>1) continue;
      const int waist=440-(int)(abs(x-258)*.17);
      Pixel sample=source.pixels[(size_t)y*source.width+279];
      if(y>waist+1) sample=source.pixels[(size_t)(y+4)*source.width+278];
      else if(y<waist-1) sample=source.pixels[(size_t)(y-7)*source.width+260];
      source.pixels[(size_t)y*source.width+x]=sample;
    }
    const NamedCrop bodies[]={
      {"thihan/idle/front.png",{43,248,139,288}},
      {"thihan/idle/back.png",{203,251,135,285}},
      {"juju/idle/front.png",{24,734,171,279}},
      {"juju/idle/back.png",{197,741,162,274}},
    };
    for(int i=0;i<4;i++) extract(source,bodies[i].crop,@(bodies[i].name),512,-1,bodies[i].crop.h-4,true);
    const NamedCrop heads[]={
      {"thihan/idle/head-front.png",{45,249,137,125}},
      {"thihan/idle/head-back.png",{203,251,133,128}},
      {"juju/idle/head-front.png",{24,735,171,132}},
      {"juju/idle/head-back.png",{197,742,160,128}},
    };
    for(int i=0;i<4;i++) extract(source,heads[i].crop,@(heads[i].name),256,-1,heads[i].crop.h-2,false);
    extract(source,(Crop){565,165,139,126},@"thihan/activities/happy-face.png",256,-1,124,false);
    extract(source,(Crop){912,165,140,122},@"thihan/activities/excited-face.png",256,-1,120,false);
    extract(source,(Crop){561,643,176,129},@"juju/activities/happy-face.png",256,-1,127,false);
    extract(source,(Crop){905,648,174,125},@"juju/activities/excited-face.png",256,-1,123,false);
    const struct { int index,boyBottom,girlBottom; } worldExpressions[]={
      {2,291,774},{4,285,773},{6,503,986},{7,511,992},{10,504,991},
    };
    for(int n=0;n<5;n++) for(int girl=0;girl<=1;girl++) {
      int i=worldExpressions[n].index;
      Crop crop=girl?girls[i]:boys[i];
      crop.h=(girl?worldExpressions[n].girlBottom:worldExpressions[n].boyBottom)-crop.y;
      NSString *file=[NSString stringWithFormat:@"%s/activities/%s-face.png",girl?"juju":"thihan",names[i]];
      extract(source,crop,file,256,-1,crop.h-2,false);
    }
    // Closed eyes are from the original Sad drawings. Keep the lower cheeks and cut the shirt.
    extract(source,(Crop){558,387,145,125},@"thihan/activities/sleep-face.png",256,-1,123,false);
    extract(source,(Crop){562,865,176,127},@"juju/activities/sleep-face.png",256,-1,125,false);
    free(source.pixels);
  }
}
